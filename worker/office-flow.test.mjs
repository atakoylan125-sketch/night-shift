import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {Readable} from 'node:stream'
import {EventEmitter} from 'node:events'
import {spawn} from 'node:child_process'
import {invoke,here,web,makeOffice} from './companion.mjs'
import {service} from './service.mjs'
const agents=['Codex','Claude Code','Devin']
const task=(agent='Codex')=>({id:crypto.randomUUID(),agent,question:'Camera angles — “göz” & $HOME',sources:'Example\nhttps://test.example/film'})
async function office(t,options={}){
 const folder=await mkdtemp(join(tmpdir(),'night-test-'))
 t.after(()=>rm(folder,{recursive:true,force:true}))
 const calls=[]
 const call=async(a,m,text)=>{calls.push({a,m,text});return m==='check'?'ready':{answer:'Sample reply'}}
 const {handler,localKey}=makeOffice({call,folder,...options})
 const send=async(path,body={},origin=here,access=localKey,headers={})=>{
  const req=Object.assign(Readable.from([Buffer.from(JSON.stringify(body))]),{url:'/desk-api/'+path,method:'POST',headers:{host:'127.0.0.1:48764',origin,'x-night-access':access,'content-type':'application/json',...headers}})
  const res=Object.assign(new EventEmitter(),{setHeader(){},writeHead(n){this.code=n;return this},end(bytes){this.body=JSON.parse(bytes)}})
  await handler(req,res)
  return {status:res.code,...res.body}
 }
 return {send,calls,handler,folder}
}
test('No unauthenticated, cross-site, non-JSON or rebinding requests reach the desktop agents',async t=>{
 const {send,calls}=await office(t)
 assert.equal((await send('run',task(),here,'')).status,401)
 assert.equal((await send('run',task(),'https://foreign.invalid')).status,403)
 assert.equal((await send('run',task(),web)).status,401)
 assert.equal((await send('run',task(),here,undefined,{host:'localhost:9999'})).status,403)
 assert.equal((await send('run',task(),here,undefined,{'content-type':'text/plain'})).status,403)
 assert.equal((await send('run',task('constructor'))).status,400)
 assert.equal((await send('run',task('sh'))).status,400)
 assert.equal((await send('run',{...task(),question:'x'.repeat(5001)})).status,400)
 assert.equal(calls.length,0)
})
test('A single-use local grant reaches only the official website, expires and can be revoked',async t=>{
 let now=Date.now()
 const {send,folder}=await office(t,{now:()=>now})
 const {code}=await send('link')
 const {access}=await send('claim',{code},web,'')
 assert.equal(access.length,64)
 assert.ok(!(await readFile(join(folder,'web-access.json'),'utf8')).includes(access))
 assert.equal((await send('claim',{code},web,'')).status,403)
 assert.equal((await send('login',{agent:'Codex'},web,access)).status,403)
 assert.equal((await send('run',task(),web,access)).answer,'Sample reply')
 assert.equal((await send('unlink',{},web,access)).status,200)
 assert.equal((await send('run',task(),web,access)).status,401)
 const invite=await send('link')
 now+=91000
 assert.equal((await send('claim',{code:invite.code},web,'')).status,403)
 const ok=await send('claim',{code:(await send('link')).code},web,'')
 now+=31*86400000
 assert.equal((await send('status',{},web,ok.access)).status,401)
})
test('Concurrent desktops, duplicate prevention, independent failures, no paid recovery',async t=>{
 const resolvers={}
 const call=async(a,m)=>m==='check'?'ready':new Promise((resolve,reject)=>{resolvers[a]={resolve,reject}})
 const {send}=await office(t,{call})
 const data=agents.map(a=>task(a)),work=data.map(x=>send('run',x))
 await new Promise(r=>setTimeout(r,30))
 assert.equal(Object.keys(resolvers).length,3)
 assert.equal((await send('run',task())).status,409)
 resolvers.Codex.resolve({answer:'A'})
 resolvers['Claude Code'].reject(Error('no'))
 resolvers.Devin.resolve({answer:'C'})
 assert.deepEqual((await Promise.all(work)).map(r=>r.status),[200,500,200])
 assert.equal((await send('run',data[0])).status,409)
})
test('Search hands the real returned excerpts to a single agent. Personal keys stay local and need opt-in',async t=>{
 const seen=[]
 const {send,calls}=await office(t,{search:async(q,opts)=>{seen.push(!!opts.key);return {text:'Source about cinematography',links:[]}}})
 await send('exa-key',{value:'abc'.repeat(8)})
 const d=task(),r=await send('search',d)
 assert.equal(calls.length,0)
 await send('search',{...task(),personal:true})
 assert.deepEqual(seen,[false,true])
 await send('run',{...d,sources:r.text})
 assert.equal(calls.length,2)
 assert.ok(calls[1].text.includes(r.text))
 assert.ok(calls[1].text.includes(d.question))
 assert.ok(!calls[1].text.includes('abc'.repeat(8)))
 const {access}=await send('claim',{code:(await send('link')).code},web,'')
 assert.equal((await send('search',{...task(),personal:true},web,access)).status,400)
})
test('The actual subprocess wrapper passes user text only on stdin, each provider runs in an empty workspace',async()=>{
 for(const agent of agents){
  const request=task(agent)
  const runner=(bin,args,options)=>{
   assert.equal(bin,agent.split(' ')[0].toLowerCase())
   assert.equal(options.shell,false)
   assert.ok(!args.includes(request.question))
   assert.ok(!options.env.OPENAI_API_KEY&&!options.env.ANTHROPIC_API_KEY&&!options.env.NIGHT_SHIFT_EXA_KEY)
   if(agent==='Claude Code')assert.ok(args.includes('--tools')&&args.includes(''))
   if(agent==='Codex')assert.ok(args.includes('read-only'))
   if(agent==='Devin')assert.ok(args.includes('./policy.json'))
   return spawn(process.execPath,['-e','process.stdin.pipe(process.stdout)'],options)
  }
  const out=await invoke(agent,'args',request.question,undefined,runner)
  assert.equal(out.answer,request.question)
 }
})
test('Exa parsing accepts JSON and event streams and rejects a failed search or unsafe URL',async()=>{
 const scope=globalThis.nightSearch
 const data={jsonrpc:'2.0',id:1,result:{content:[{type:'text',text:'Title: Camera\nURL: https://example.org/camera\nHighlights: Light meter\n# Heading\nYears of study.\nTitle: Lens\nURL: https://example.org/lens\nLens design'}]}}
 for(const body of [JSON.stringify(data),'event: message\ndata: '+JSON.stringify(data)+'\n\n']){
  const result=await scope.search('lens',{send:async(u,opt)=>{
   assert.equal(u,'https://mcp.exa.ai/mcp')
   assert.equal(opt.headers['x-api-key'],undefined)
   assert.equal(JSON.parse(opt.body).params.name,'web_search_exa')
   return new Response(body)
  }})
  assert.equal(result.links.length,2)
  assert.match(result.text,/Years of study/)
 }
 assert.equal(scope.parse({structuredContent:{results:[{url:'javascript:evil'}]}}).links.length,0)
 assert.throws(()=>scope.parse({isError:true,content:[{type:'text',text:'limit reached'}]}),/limit/)
 await assert.rejects(scope.search('x',{send:async()=>new Response('',{status:429})}),/limit/)
})
test('The web server cannot run local commands and the interface has no scheduled workflow controls',async()=>{
 for(const path of ['/desk-api/run','/api/start','/hooks']){
  assert.equal((await service(new Request(web+path,{method:'POST'}),{})).status,404)
 }
 for(const file of ['worker/studio.html','public/app.js','public/agents.js','public/direct.js','public/privacy.html']){
  const text=await readFile(new URL('../'+file,import.meta.url),'utf8')
  assert.doesNotMatch(text,/automations|report_automation|autoHub|chatgpt\.com\/plugins|Copy live task|webhook/i)
 }
})
test('No model launches for an account that is unavailable',async t=>{
 const seen=[]
 const {send}=await office(t,{call:async(a,m)=>{seen.push(m);return 'login'}})
 assert.equal((await send('run',task())).status,409)
 assert.deepEqual(seen,['check'])
})

test('Shipped UI links once, runs Exa then sends the retrieved text, and updates only the selected desk',async()=>{
 const {runInNewContext}=await import('node:vm')
 const src=await readFile(new URL('../public/direct.js',import.meta.url),'utf8')
 const next=()=>new Promise(r=>setImmediate(r))
 const elements=new Map(),saved=new Map(),events=[],requests=[],jobs=[]
 function node(id){
  const n={children:[],dataset:{},classList:{toggle(){},add(){}},isConnected:true,
   setAttribute(k,v){this[k]=v},querySelector(){return this.span??=node()},focus(){},append(x){this.children.push(x)},
   replaceChildren(){this.children=[]},click(){return this.onclick?.({currentTarget:this})},textContent:'',value:''}
  if(id)elements.set('#'+id,n)
  return n
 }
 const $=id=>elements.get(id)
 node('newTask');node('account')
 let finish
 const ctx={URL,URLSearchParams,AbortSignal,AbortController,crypto,chosen:'Codex',jobs,local:true,
  location:{origin:here,search:'',hash:'#local='+'f'.repeat(64),pathname:'/'},history:{replaceState(){}},
  localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)},document:{dispatchEvent:e=>events.push(e.detail)},
  CustomEvent:class{constructor(_,init){this.detail=init.detail}},confirm:()=>true,addEventListener(){},innerWidth:1250,
  firstSeat:n=>n==='Codex',showSeat(){},activeJob:n=>ctx.jobs.find(j=>j.active&&j.agent===n),statusUI(){},
  dlg:{open:false},panel(_,pic,html){ctx.dlg.open=true;for(const m of html.matchAll(/id="([^"]+)"/g))node(m[1])},
  $,add(parent,tag,txt){const item=node();item.textContent=txt;parent.append(item);return item},
  focusDesk(name){ctx.dlg.open=false;ctx.chosen=name},
  async fetch(url,opts){
   const action=url.split('/').pop(),body=JSON.parse(opts.body)
   requests.push({action,body})
   if(action==='status')return Response.json({agents:Object.fromEntries(agents.map(a=>[a,'ready']))})
   if(action==='search')return Response.json({text:'Exa film notes',links:[{url:'https://example.org',title:'Source'}]})
   if(action==='run')return new Promise(r=>{finish=()=>r(Response.json({answer:'A researched answer'}))})
   throw Error('Unexpected path '+action)
  }}
 ctx.window=ctx
 runInNewContext(src,ctx)
 await next();await next()
 for(const name of agents){
  ctx.openTask(name)
  $('#brief').value='A film question'
  $('#submit').click()
  await next();await next()
  assert.deepEqual(requests.slice(-2).map(r=>r.action),['search','run'])
  assert.equal(requests.at(-1).body.sources,'Exa film notes')
  assert.equal(requests.at(-1).body.agent,name)
  assert.equal(ctx.dlg.open,false)
  assert.equal(ctx.activeJob(name).phase,'Working')
  assert.deepEqual(events.slice(-2).map(e=>e.phase),['start','end'])
  assert.equal(events.at(-1).requester,name)
  finish();await next()
  assert.equal(ctx.jobs[0].answer,'A researched answer')
  assert.equal(ctx.activeJob(name),undefined)
  ctx.openResult(name)
  assert.equal($('#answer').textContent,'A researched answer')
 }
 ctx.openTask('Codex',true)
 $('#brief').value='A stand-alone search'
 $('#submit').click();await next()
 assert.equal(requests.at(-1).action,'search')
 assert.equal(ctx.jobs[0].label,'Exa')
 assert.equal(ctx.jobs[0].answer,'Exa film notes')
})
