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
 return {sqlite,DB,send,desk}
}
test('Expiry physically deletes old records only, including legacy R2 files',async()=>{
 const {sqlite,DB,send,desk}=setup()
 const tab={'X-Studio-Tab':'2'.repeat(64),'X-Studio':'account'}
 const {code}=await send('/api/account?action=issue&desk=Codex',{},tab)
 assert.ok(code)
 assert.equal((await desk(code,'check')).result.isError,false)
 assert.equal((await desk(code,'start',{question:'Is the light warm?'})).result.isError,false)
 assert.equal((await desk(code,'end',{answer:'Warm.',sources:[{title:'Source',url:origin}]})).result.isError,false)
 assert.equal((await send('/api/exa-status?last=1',null,tab)).answer,'Warm.')
 assert.equal((await send('/api/exa-status?last=1',null,{'X-Studio-Tab':'3'.repeat(64)})).answer,undefined)
 const now=Date.now()
 const removed=[]
 const fake={list:async({prefix})=>({objects:[{key:prefix+'other/file.json',uploaded:0},{key:prefix+'x/search.json',uploaded:now-shift},{key:prefix+'x/watch.json',uploaded:now+shift}]}),delete:async keys=>removed.push(...keys)}
 await sweep(DB,fake,now+shift+1)
 assert.deepEqual(removed.sort(),['studio/x/search.json','temporary/x/search.json'])
 assert.equal(sqlite.prepare('SELECT count(*) AS n FROM short_lived').get().n,0)
 assert.equal((await desk(code,'check')).result.isError,true)
})
test('Private erasure requires same-origin possession and leaves another desk untouched',async()=>{
 const {sqlite,send,desk}=setup()
 const h={'X-Studio':'erase-office','X-Office-Scope':'guest','X-Studio-Tab':'d'.repeat(64)}
 const issue=k=>send('/api/account?action=issue&desk=Devin',{},{...h,'X-Studio-Tab':k,'X-Studio':'account'})
 const {code}=await issue(h['X-Studio-Tab']),other=await issue('b'.repeat(64))
 assert.equal((await desk(code,'start',{question:'test'})).result.isError,false)
 assert.equal((await send('/api/privacy',{},{})).status,403)
 assert.equal((await send('/api/privacy',{},{...h,origin:'https://other.invalid'})).status,403)
 assert.equal((await send('/api/privacy',{},{...h,'oai-authenticated-user-id':'person'})).status,409)
 assert.equal((await send('/api/privacy',{},h)).deleted,true)
 assert.equal((await desk(code,'check')).result.isError,true)
 assert.equal((await desk(other.code,'check')).result.isError,false)
 assert.equal(sqlite.prepare('SELECT count(*) AS n FROM short_lived').get().n,2)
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
test('Retired endpoints no longer accept links or events, including signed MCP',async()=>{
 const {DB,send}=setup()
 for(const path of ['/hooks','/api/automations','/api/start','/desk-api/run']){
  for(const method of ['POST','GET'])assert.equal((await service(new Request(origin+path,{method}),{DB})).status,404)
 }
 for(const path of ['/mcp','/desk']){
  const h={'oai-authenticated-user-id':'member'}
  const r=await send(path,{jsonrpc:'2.0',id:1,method:'tools/list'},h)
  assert.ok(r.result.tools.every(t=>!t.name.includes('automation')))
  const x=await send(path,{jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'report_automation',arguments:{event:'start'}}},h)
  assert.equal(x.result.isError,true)
 }
})
test('Independent copies reject forwarded account identity',async()=>{
 const {default:free}=await import('./free-office.mjs')
 const {DB}=setup()
 const req=path=>free.fetch(new Request(origin+path,{headers:{'oai-authenticated-user-id':'untrusted'}}),{DB})
 assert.equal((await (await req('/api/account')).json()).signedIn,false)
 assert.equal((await req('/mcp')).status,404)
 assert.equal((await req('/hooks')).status,404)
 await free.scheduled({},{DB})
})
