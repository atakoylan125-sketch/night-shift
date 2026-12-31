// Execute exactly the migration and prepared SQL that ship, against SQLite.
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {desks as providers} from './desk.mjs'
const desks=providers.slice(0,3)
import {research} from './research.mjs'
import {automations} from './automations.mjs'
const origin='https://studio.test',device='a'.repeat(64)
const db=new DatabaseSync(':memory:')
db.exec(readFileSync(new URL('../drizzle/0000_lean_sentry.sql',import.meta.url),'utf8'))
const d1={
 prepare(q){return {bind(...args){
  const stmt=db.prepare(q)
  return {first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)}),run:()=>stmt.run(...args)}
 }}},
 batch(list){
  db.exec('BEGIN')
  try{const r=list.map(s=>s.all());db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}
 }
}
const send=async(path,data,headers={},code=200)=>{
 const r=new Request(origin+path,{method:data?'POST':'GET',headers,body:data&&JSON.stringify(data)})
 const response=path==='/desk'||path==='/mcp'?await research(r,null,d1):await automations(r,d1)
 const result=await response.json()
 assert.equal(response.status,code,JSON.stringify(result.error||code))
 return result
}
const office=(data,user,code=200,extra={})=>send('/api/automations',data,{origin,'X-Studio':'automations',...(user?{'oai-authenticated-user-id':user}:{'X-Night-Office':device}),...extra},code)
const create=(desk,label=desk,user)=>office({action:'create',desk,label},user)
const post=(t,data,code)=>send('/hooks',data,{'X-Night-Key':t},code)
const rpc=async(args,who,headers={})=>(await send(who?'/mcp':'/desk',{jsonrpc:'2.0',method:'tools/call',id:2,params:{name:'report_automation',arguments:args}},who?{'oai-authenticated-user-id':who}:headers)).result
const sample={runId:'build.1',task:'New shots'}
let links
test('Three independent desk connections and real concurrent lifecycle requests through MCP and HTTP',async()=>{
 links=await Promise.all(desks.map(d=>create(d)))
 const [a,b,c]=links.map(l=>l.token)
 assert.equal(new Set([a,b,c]).size,3)
 for(const token of [a,b,c])assert.equal((await rpc({token,event:'check'})).isError,false)
 assert.equal((await office()).runs.length,0)
 const start={...sample,event:'start'}
 const [,claude]=await Promise.all([post(a,start),rpc({...start,exa:true,token:b}),send('/hooks',start,{authorization:'Bearer '+c})])
 assert.equal(claude.isError,false)
 const live=await office()
 assert.deepEqual(live.runs.map(r=>r.agent).sort(),[...desks].sort())
 assert.ok(live.runs.every(r=>r.status==='running'))
 assert.deepEqual(live.runs.filter(r=>r.exa).map(r=>r.agent),['Claude Code'])
 assert.ok(!JSON.stringify(live).includes('ns_'))
 await post(a,{...start,runId:'build.2'})
 await post(a,{event:'complete',runId:'build.2',url:'https://example.com',message:'Rendered'})
 await post(c,{event:'error',runId:'build.1',message:'Render failed'})
 assert.equal((await rpc({event:'progress',runId:'build.1',message:'Lighting'},null,{'X-Night-Key':b})).isError,false)
 const {runs}=await office()
 assert.equal(runs.filter(r=>r.status==='running').length,2)
 assert.equal(runs.find(r=>r.agent==='Devin').status,'failed')
 assert.equal(runs.find(r=>r.agent==='Claude Code').message,'Lighting')
 assert.equal(runs.find(r=>r.status==='done').url,'https://example.com')
})
test('Guest/signed isolation, owner-only endpoints, malformed bodies, origins, URL and desk validation',async()=>{
 const {id,token}=links[0]
 for(const who of ['alice','bob'])assert.equal((await office(null,who)).runs.length,0)
 assert.equal((await office(null,null,200,{'X-Night-Office':'1'.repeat(64)})).runs.length,0)
 for(const action of ['rotate','revoke'])await office({id,action},'alice',404)
 await office({id,action:'revoke'},null,403,{origin:'https://untrusted.example'})
 await office(null,null,401,{'X-Night-Office':token})
 await send('/api/automations',undefined,{},403)
 await send('/hooks',{event:'check'},{},401)
 await send('/hooks',{event:'check'},{'X-Night-Key':token,origin:'https://other.test'},403)
 for(const fields of [{desk:'Devin'},{url:'javascript:alert(1)'},{seq:1.1},{message:token},{message:'x'.repeat(1201)},{url:'https://me:p@example.com'},{exa:'true'},{runId:'!'}, {event:'delete'},{event:'check'}])
  await post(token,{...sample,event:'progress',...fields},400)
 await post(token,{event:'check',x:'x'.repeat(16500)},400)
 await office({action:'create',label:'Test',desk:'Unknown'},null,400)
 await office({action:'create',label:'codex',desk:'Codex'},null,409)
 assert.equal((await rpc({event:'check',connection:id},'alice')).isError,true)
 assert.equal((await rpc({event:'check',token,connection:id})).isError,true)
 assert.equal((await rpc({event:'check',token},'alice')).isError,true)
})
test('Time, retries, race between terminal states, same-desk isolation and closed-tab history',async()=>{
 const real=Date.now
 try{
  const start=real()
  Date.now=()=>start+9*3600000
  const token=links[0].token
  assert.equal((await office()).runs.filter(r=>r.status==='running').length,2)
  assert.equal((await post(token,{event:'start',...sample})).duplicate,true)
  await post(token,{event:'progress',runId:'missing'},409)
  await post(token,{...sample,event:'progress',seq:3,message:'Actual progress'})
  await post(token,{...sample,event:'progress',seq:2,message:'Older'},409)
  const done={...sample,event:'complete',message:'Saved'}
  await post(token,done)
  assert.equal((await post(token,{...done,message:'Replacement'})).duplicate,true)
  for(const event of ['error','start','progress'])await post(token,{...sample,event},409)
  assert.equal((await office()).runs.find(r=>r.agent==='Codex'&&r.runId==='build.1').message,'Saved')
  Date.now=()=>start+2*86400000
  assert.equal((await office()).runs.filter(r=>r.status==='stale').length,1)
  await post(links[1].token,{...done,message:'Finished overnight'})
  assert.ok((await office()).runs.some(r=>r.message==='Finished overnight'))
 }finally{Date.now=real}
})
test('Rotation, revocation with active work, result-only reports, clearing and native authenticated tool',async()=>{
 const {id,token}=await create('Claude Code','New footage','a')
 const c={connection:id,event:'check'}
 assert.equal((await rpc(c,'a')).isError,false)
 assert.equal((await rpc(c,'b')).isError,true)
 const rotated=await office({action:'rotate',id},'a')
 await post(token,{event:'check'},401)
 await post(rotated.token,{event:'complete',runId:'output',message:'Ready'})
 assert.equal((await rpc({...c,event:'start',...sample},'a')).isError,false)
 await office({action:'revoke',id},'a')
 await post(rotated.token,{event:'check'},401)
 assert.equal((await rpc(c,'a')).isError,true)
 const current=await office(null,'a')
 assert.equal(current.links.length,0)
 assert.deepEqual(current.runs.map(r=>r.status).sort(),['done','stopped'])
 await office({action:'clear',id},'b')
 assert.equal((await office(null,'a')).runs.length,2)
 await office({action:'clear',id},'a')
 assert.equal((await office(null,'a')).runs.length,0)
})
test('Bounded jobs, parallel copies, delayed updates and 50 saved results per link',async()=>{
 const {token}=await create('Devin','Renders','other')
 const start={event:'start',...sample}
 const parallel=await Promise.all(Array.from({length:6},()=>post(token,start)))
 assert.equal(parallel.filter(r=>!r.duplicate).length,1)
 for(let i=1;i<=5;i++)await post(token,{...start,runId:'v'+i})
 await post(token,{...start,runId:'too-many'},429)
 for(let i=0;i<58;i++)await post(token,{event:'complete',runId:String(i)})
 const {runs}=await office(null,'other')
 assert.equal(runs.length,56)
 assert.equal(runs.filter(r=>r.status==='running').length,6)
})

import {runInNewContext} from 'node:vm'
test('Release check • real browser controller consumes three jobs, history survives reopening, no phantom Exa',async()=>{
 const code=readFileSync(new URL('../public/automations.js',import.meta.url),'utf8')
 const html=readFileSync(new URL('./studio.html',import.meta.url),'utf8')
 assert.doesNotMatch(code,/Preview test|Start three|End QA|qa-1798/)
 assert.match(html,/id="autoHub"/)
 assert.match(html,/src="automations.js/)
 const user='qa-office'
 const makeRoom=async()=>{
  let next,loaded
  const ready=new Promise(r=>{loaded=r}),events=[]
  const context={local:false,names:desks,chosen:'Claude Code',location:new URL(origin),AbortSignal,URLSearchParams,
   crypto,clearTimeout(){},setTimeout(fn){next=fn;loaded()},statusUI(){},document:{addEventListener(){},dispatchEvent:e=>events.push(e.detail)},
   CustomEvent:class{constructor(type,{detail}){this.detail=detail}},dlg:{open:false,addEventListener(){}},
   $:s=>s==='#autoHub'?{classList:{toggle(){}}}:null,
   window:{addEventListener(){},officeAccount:{ready:async()=>({signedIn:true})}},
   fetch:(url,opts)=>automations(new Request(origin+url,{...opts,headers:{...opts.headers,'oai-authenticated-user-id':user,origin}}),d1)}
  runInNewContext(code,context)
  await ready
  return {ui:context.window.nightRuns,events,tick:()=>next()}
 }
 const ids=await Promise.all(desks.map(d=>create(d,'Movie night',user)))
 const room=await makeRoom()
 assert.equal(room.ui.label(),'')
 const event=(index,event,fields={})=>post(ids[index].token,{event,...sample,...fields})
 await Promise.all(ids.map((_,i)=>event(i,'start',{exa:i===1})))
 await room.tick()
 assert.ok(desks.every(room.ui.busy))
 assert.equal(room.ui.label(),'3 agents · 3 running')
 assert.deepEqual(room.events.map(e=>[e.requester,e.phase]),[['Claude Code','start']])
 await Promise.all([event(1,'complete',{message:'Finished',url:'https://example.org'}),event(2,'error',{message:'Offline'}),event(0,'progress',{message:'Still working'})])
 await room.tick();await room.tick()
 assert.deepEqual(desks.map(room.ui.busy),[true,false,false])
 assert.equal(room.events.length,2)
 assert.equal(room.events[1].finding.answer,'Finished')
 await event(0,'complete',{message:'Later result'})
 const reopened=await makeRoom()
 assert.equal(reopened.ui.history().length,3)
 assert.equal(reopened.ui.label(),'')
 assert.equal(reopened.events.length,0)
 assert.equal(reopened.ui.history().find(j=>j.agent==='Codex').result,'Later result')
 assert.equal(reopened.ui.history().find(j=>j.agent==='Devin').status,'failed')
})

test('Shared 3D seat preserves separate Codex and ChatGPT credentials and results',async()=>{
 const name='dual-seat'
 const [codex,chat]=await Promise.all(['Codex','ChatGPT'].map(label=>create(label,'Briefing',name)))
 await Promise.all([codex,chat].map(l=>post(l.token,{...sample,event:'start'})))
 await post(chat.token,{...sample,event:'complete',message:'Chat summary'})
 const {runs}=await office(null,name)
 assert.equal(runs.length,2)
 assert.equal(runs.find(r=>r.agent==='Codex').status,'running')
 assert.equal(runs.find(r=>r.agent==='ChatGPT').message,'Chat summary')
 await office({id:chat.id,action:'revoke'},name)
 await post(chat.token,{event:'check'},401)
 await post(codex.token,{event:'check'})
})
