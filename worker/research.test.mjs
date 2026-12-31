import {research} from './research.mjs'
import assert from 'node:assert/strict'
let data
const saved=new Map()
let tick=Date.now()
Date.now=()=>++tick
const bucket={get:async k=>saved.has(k)?{json:()=>JSON.parse(saved.get(k))}:null,put:async(k,s)=>{data=s;saved.set(k,s);return true}}
function ageAll(age,phase){
 for(const [key,raw] of saved){
  const old=JSON.parse(raw)
  saved.set(key,JSON.stringify({...old,at:old.at-age,phase:phase||old.phase}))
 }
}
const send=async(method,name,args,auth=true)=>{
 const request=new Request('https://example.invalid/mcp',{method:'POST',headers:auth?{'oai-authenticated-user-id':'demo'}:{},body:JSON.stringify({id:1,jsonrpc:'2.0',method,params:{name,arguments:args}})})
 return (await (await research(request,bucket)).json()).result
}
const read=async()=>await (await research(new Request('https://example.invalid/api/exa-status',{headers:{'oai-authenticated-user-id':'demo'}}),bucket)).json()
assert.equal((await send('initialize')).serverInfo.title,'Night Shift')
assert.equal((await send('tools/list')).tools.length,3)
assert.equal((await send('server/discover')).supportedVersions[0],'2026-07-28')
const act=(phase,auth=true)=>send('tools/call','signal_exa_search',{phase},auth)
assert.equal((await act('start',false)).isError,true)
assert.equal((await send('tools/call','signal_exa_search',{phase:'start',query:'no'})).isError,true)
assert.equal((await read()).phase,'idle')
assert.equal((await act('start')).isError,false)
let start=await read()
assert.equal(start.phase,'start')
await act('end')
assert.equal((await read()).phase,'end')
assert.equal((await read()).run,start.run)
await act('start')
assert.notEqual((await read()).run,start.run)
await act('error')
assert.equal((await read()).phase,'error')
assert.deepEqual(Object.keys(JSON.parse(data)).sort(),['at','phase','requester','run'])
assert.equal((await read()).requester,'Codex')
const signal=(phase,requester)=>send('tools/call','signal_exa_search',{phase,requester})
assert.equal((await signal('start','Unknown')).isError,true)
for(const requester of ['Claude Code','Devin','ChatGPT']){
 assert.equal((await signal('start',requester)).isError,false)
 assert.equal((await read()).requester,requester)
 assert.equal((await signal('end','Codex')).isError,true)
 assert.equal((await act('end')).isError,false)
 assert.equal((await read()).requester,requester)
}
ageAll(125000)
assert.equal((await read()).phase,'idle')
console.log('Studio protocol, permissions, signal transitions and expiry passed')

const tell=args=>send('tools/call','signal_exa_search',args)
assert.equal((await tell({phase:'start',question:'How was it lit?'})).isError,false)
const run=(await read()).run
assert.equal((await tell({phase:'end',run:'old'})).isError,true)
assert.equal((await tell({phase:'end',sources:[{title:'x',url:'javascript:bad'}]})).isError,true)
assert.equal((await tell({phase:'end',run,answer:'A test.',sources:[{title:'Source',url:'https://example.com'}]})).isError,false)
assert.equal((await read()).question,'How was it lit?')
assert.equal((await read()).answer,'A test.')
assert.equal((await tell({phase:'error'})).isError,true)
for(const headers of [{},{'oai-authenticated-user-id':'someone-else'}]){
 const r=await research(new Request('https://example.invalid/api/exa-status',{headers}),bucket)
 assert.equal((await r.json()).answer,undefined)
}
const reopen=async user=>(await research(new Request('https://example.invalid/api/exa-status?last=1',{headers:user?{'oai-authenticated-user-id':user}:{}}),bucket)).json()
ageAll(300000)
assert.equal((await read()).phase,'idle')
assert.equal((await reopen('demo')).archived,true)
assert.equal((await reopen('demo')).answer,'A test.')
assert.equal((await reopen('other')).answer,undefined)
assert.equal((await reopen()).phase,'offline')
ageAll(9*3600000)
assert.equal((await reopen('demo')).phase,'idle')
await act('start')
ageAll(300000)
assert.equal((await reopen('demo')).phase,'start')
ageAll(9*3600000)
assert.equal((await reopen('demo')).phase,'idle')
console.log('Reopening a completed note, expiry and visitor boundaries passed')
