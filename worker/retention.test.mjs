import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import {readFileSync,readdirSync} from 'node:fs'
import {day,shift,inactive,shortStore,sweep} from './retention.mjs'
import {service,busy} from './service.mjs'
import {scope} from './desk.mjs'
const root=new URL('../drizzle/',import.meta.url)
const origin='https://studio.test'
function setup(){
 const sqlite=new DatabaseSync(':memory:')
 sqlite.exec('PRAGMA foreign_keys=ON')
 for(const name of readdirSync(root).filter(n=>n.endsWith('.sql')).sort())sqlite.exec(readFileSync(new URL(name,root),'utf8'))
 const DB={
  prepare(q){return {bind(...values){
   const s=sqlite.prepare(q)
   return {first:()=>s.get(...values)??null,all:()=>({results:s.all(...values),success:true}),run:()=>s.run(...values)}
  }}},
  batch(list){sqlite.exec('BEGIN');try{const r=list.map(s=>s.all());sqlite.exec('COMMIT');return r}catch(e){sqlite.exec('ROLLBACK');throw e}}
 }
 const send=async(path,body,headers={})=>{
  const r=await service(new Request(origin+path,{headers:{origin,...headers},method:body?'POST':'GET',body:body&&JSON.stringify(body)}),{DB})
  const json=await r.json()
  return {status:r.status,...json}
 }
 const desk=(token,phase,extra={})=>send('/desk',{jsonrpc:'2.0',id:2,method:'tools/call',params:{name:'report_exa_search',arguments:{code:token,phase,...extra}}})
 const home=(data,key)=>send('/api/automations',data,{'X-Studio':'automations','X-Night-Office':key})
 return {sqlite,DB,send,desk,home}
}
test('Expiry physically deletes old records only, including legacy R2 files',async()=>{
 const {sqlite,DB,send,desk,home}=setup()
 const tab={'X-Studio-Tab':'2'.repeat(64),'X-Studio':'account'}
 const {code}=await send('/api/account?action=issue&desk=Codex',{},tab)
 assert.ok(code)
 assert.equal((await desk(code,'check')).result.isError,false)
 assert.equal((await desk(code,'start',{question:'Is the light warm?'})).result.isError,false)
 assert.equal((await desk(code,'end',{answer:'Warm.',sources:[{title:'Source',url:origin}]})).result.isError,false)
 assert.equal((await send('/api/exa-status?last=1',null,tab)).answer,'Warm.')
 assert.equal((await send('/api/exa-status?last=1',null,{'X-Studio-Tab':'3'.repeat(64)})).answer,undefined)
 const by='a'.repeat(64)
 const {token,id}=await home({action:'create',label:'A',desk:'Codex'},by)
 const report=(runId)=>send('/hooks',{event:'complete',runId},{'X-Night-Key':token})
 assert.equal((await report('yesterday')).status,200)
 const now=Date.now()
 const removed=[]
 const fake={list:async({prefix})=>({objects:[{key:prefix+'other/file.json',uploaded:0},{key:prefix+'x/search.json',uploaded:now-shift},{key:prefix+'x/watch.json',uploaded:now+shift}]}),delete:async keys=>removed.push(...keys)}
 await sweep(DB,fake,now+shift+1)
 assert.deepEqual(removed.sort(),['studio/x/search.json','temporary/x/search.json'])
 assert.equal(sqlite.prepare('SELECT count(*) AS n FROM short_lived').get().n,0)
 assert.equal((await desk(code,'check')).result.isError,true)
 assert.equal((await home(null,by)).runs.length,1)
 sqlite.prepare('UPDATE runs SET updated=?').run(now-4*day)
 assert.equal((await home(null,by)).runs.length,0)
 await sweep(DB,null,now+3*day+1)
 assert.equal(sqlite.prepare('SELECT count(*) AS n FROM runs').get().n,0)
 assert.equal((await report('new')).status,200)
 await home({action:'clear',id},by)
 assert.equal((await report('again')).status,200)
 sqlite.prepare('UPDATE connectors SET created=?,checked=?').run(now-inactive-1,now-day)
 await sweep(DB,null,now)
 assert.equal((await home(null,by)).links.length,1)
 await sweep(DB,null,now+inactive+10000)
 assert.equal((await report('no')).status,401)
 assert.equal(sqlite.prepare('SELECT count(*) AS n FROM connectors').get().n,0)
})
test('Private erasure requires same-origin possession and leaves a different office running',async()=>{
 const {DB,sqlite,send,home,desk}=setup()
 const a='b'.repeat(64),b='c'.repeat(64),data={action:'create',label:'Daily',desk:'Devin'}
 const [first,second]=await Promise.all([home(data,a),home(data,b)])
 for(const obj of [first,second])assert.equal((await send('/hooks',{event:'start',runId:'run'},{'X-Night-Key':obj.token})).status,200)
 const h={'X-Studio':'erase-office','X-Office-Scope':'guest','X-Night-Office':a,'X-Studio-Tab':'d'.repeat(64)}
 const {code}=await send('/api/account?action=issue&desk=Devin',{},{...h,'X-Studio':'account'})
 assert.equal((await desk(code,'start',{question:'test'})).result.isError,false)
 assert.equal((await send('/api/privacy',{},{})).status,403)
 assert.equal((await send('/api/privacy',{},{...h,origin:'https://other.invalid'})).status,403)
 assert.equal((await send('/api/privacy',{},{...h,'oai-authenticated-user-id':'person'})).status,409)
 assert.equal((await send('/api/privacy',{},h)).deleted,true)
 assert.equal((await desk(code,'check')).result.isError,true)
 assert.equal((await home(null,a)).links.length,0)
 assert.equal((await home(null,b)).runs.length,1)
 assert.equal(sqlite.prepare('SELECT count(*) AS n FROM runs').get().n,1)
 assert.equal(sqlite.prepare('SELECT count(*) AS n FROM short_lived').get().n,0)
 assert.equal((await send('/hooks',{event:'check'},{'X-Night-Key':first.token})).status,401)
 const signed={'oai-authenticated-user-id':'member','X-Studio':'automations'}
 const live=await send('/api/automations',data,signed)
 assert.ok(live.id)
 assert.equal((await send('/api/privacy',{},{...signed,'X-Studio':'erase-office','X-Office-Scope':await scope('member')})).deleted,true)
 assert.equal((await send('/api/automations',null,signed)).links.length,0)
})
test('Conditional writes never revive expired data and a new shift can reuse the desk',async()=>{
 const {DB,sqlite}=setup(),store=shortStore(DB)
 const k='studio/example/search.json',raw=JSON.stringify({at:Date.now()})
 const first=await store.put(k,raw)
 assert.ok(first.etag)
 assert.equal(await store.put(k,raw,{onlyIf:{etagMatches:'old'}}),null)
 assert.equal(await store.put(k,raw,{onlyIf:{etagDoesNotMatch:'*'}}),null)
 sqlite.exec('UPDATE short_lived SET expires=1')
 assert.equal(await store.get(k),null)
 assert.equal(await store.put(k,raw,{onlyIf:{etagMatches:first.etag}}),null)
 assert.ok(await store.put(k,raw,{onlyIf:{etagDoesNotMatch:'*'}}))
})
test('Maintenance only runs with authenticated native tools and fixed expiry rules',async()=>{
 const {send}=setup()
 const req=(path,auth,args={})=>send(path,{jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'clean_expired_records',arguments:args}},auth?{'oai-authenticated-user-id':'owner'}:{})
 assert.equal((await req('/desk',true)).result.isError,true)
 assert.equal((await req('/mcp',false)).result.isError,true)
 assert.equal((await req('/mcp',true,{now:9999})).result.isError,true)
 assert.equal((await req('/mcp',true)).result.isError,false)
})
test('Burst circuit recovers and never locks out user erasure',()=>{
 const req={method:'POST'},now=Date.now()+60000
 for(let i=0;i<30;i++)assert.equal(busy(req,'/api/account',now),false)
 assert.equal(busy(req,'/api/account',now),true)
 assert.equal(busy(req,'/api/privacy',now),false)
 assert.equal(busy(req,'/api/account',now+10000),false)
})
test('Independent free copies support guest workflows and reject forwarded account identity',async()=>{
 const {default:free}=await import('./free-office.mjs')
 const {DB,sqlite}=setup()
 const asVisitor=async(path,body,headers={})=>free.fetch(new Request(origin+path,{method:body?'POST':'GET',headers:{'oai-authenticated-user-id':'untrusted',origin,...headers},body:body?JSON.stringify(body):undefined}),{DB})
 const user=await (await asVisitor('/api/account')).json()
 assert.equal(user.signedIn,false)
 assert.equal((await asVisitor('/mcp',{})).status,404)
 const h={'X-Studio':'automations','X-Night-Office':'e'.repeat(64)}
 const link=await (await asVisitor('/api/automations',{action:'create',label:'Daily',desk:'Codex'},h)).json()
 assert.ok(link.token)
 assert.equal((await asVisitor('/hooks',{event:'complete',runId:'daily'},{'X-Night-Key':link.token})).status,200)
 assert.equal((await (await asVisitor('/api/automations',null,h)).json()).runs.length,1)
 sqlite.exec('UPDATE runs SET updated=1')
 await free.scheduled({},{DB})
 assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM runs').get().n,0)
})
