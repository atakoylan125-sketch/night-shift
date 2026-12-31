import {research} from './research.mjs'
import assert from 'node:assert/strict'
let tick=Date.now()
Date.now=()=>++tick
const env=new Map()
const bucket={
 get:async k=>env.get(k),delete:async k=>env.delete(k),
 put:async(k,data,{onlyIf:c,customMetadata}={})=>{
  if(c?.etagMatches&&env.get(k)?.etag!==c.etagMatches||c?.etagDoesNotMatch&&env.has(k))return null
  env.set(k,{etag:crypto.randomUUID(),customMetadata,json:()=>JSON.parse(data)})
  return env.get(k)
 }}
const origin='https://example.test'
const call=(who,path,body,from=origin)=>research(new Request(origin+path,{method:body?'POST':'GET',headers:{...(who?{'oai-authenticated-user-id':who}:{}),origin:from,'x-studio':'account'},body:body?JSON.stringify(body):undefined}),bucket)
const api=async(who,path='/api/account',body)=>await (await call(who,path,body)).json()
const result=async(code,phase,args={})=>(await api(null,'/desk',{jsonrpc:'2.0',id:2,method:'tools/call',params:{name:'report_exa_search',arguments:{code,phase,...args}}})).result
const grant='/api/account?action=issue&desk=',revoke=grant.replace('issue','revoke')
assert.equal((await call(null,grant+'Devin',{})).status,401)
assert.equal((await call('alice',grant+'Devin',{},'https://evil.invalid')).status,403)
assert.equal((await api(null)).signedIn,false)
assert.notEqual((await api('alice')).scope,(await api('bob')).scope)
assert.equal((await result('invalid','check')).isError,true)
assert.equal((await api(null,'/desk',{jsonrpc:'2.0',id:2,method:'tools/list'})).result.tools.length,2)
for(const name of ['Devin','Claude Code','Codex','ChatGPT']){
 const {code}=await api('alice',grant+encodeURIComponent(name),{})
 assert.ok(code)
 assert.equal((await result(code,'check')).isError,false)
 assert.ok((await api('alice')).pairs[0].seen)
 assert.equal((await api('bob')).pairs.length,0)
 assert.equal((await result(code,'start',{question:'A private question',requester:'Codex'})).isError,true)
 assert.equal((await result(code,'start',{question:'A private question'})).isError,false)
 assert.equal((await api('alice','/api/exa-status')).requester,name)
 assert.equal((await api('bob','/api/exa-status')).phase,'idle')
 assert.equal((await result(code,'end',{answer:'abc',sources:[{title:'x',url:'javascript:evil'}]})).isError,true)
 assert.equal((await result(code,'end',{answer:'abc',sources:[{title:'x',url:'https://example.net/'}]})).isError,false)
 assert.equal((await api('alice','/api/exa-status')).answer,'abc')
 assert.equal((await api(null,'/api/exa-status')).answer,undefined)
 assert.ok((await api('alice',revoke+encodeURIComponent(name),{})).revoked)
 assert.equal((await result(code,'check')).isError,true)
}
const {code}=await api('bob',grant+'Devin',{})
const now=Date.now
Date.now=()=>now()+3600000*9
assert.equal((await result(code,'check')).isError,true)
Date.now=now
console.log('Guest, account boundaries, MCP, four desk permissions, revocation, expiry and cross-origin tests passed.')
