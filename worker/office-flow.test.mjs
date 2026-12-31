// Exercise the shipped account & signal controllers against the actual Worker
// without signing into a provider, billing an API, or touching production data.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {runInNewContext} from 'node:vm'
import {research} from './research.mjs'
import {desks} from './desk.mjs'
const [controller,signals]=await Promise.all(['account','signals'].map(k=>readFile(new URL('../public/'+k+'.js',import.meta.url),'utf8')))
const picker=await readFile(new URL('../public/seat-picker.js',import.meta.url),'utf8')
const store=new Map()
const bucket={
 get:async k=>store.get(k),delete:async k=>store.delete(k),
 put:async(k,data,{onlyIf:c,customMetadata}={})=>{
  if(c?.etagMatches&&store.get(k)?.etag!==c.etagMatches||c?.etagDoesNotMatch&&store.has(k))return null
  const file={etag:crypto.randomUUID(),customMetadata,json:()=>JSON.parse(data)}
  store.set(k,file);return file
 }
}
const origin='https://night.example'
const send=(path,init={},user='')=>research(new Request(origin+path,{...init,headers:{origin,...init.headers,...(user?{'oai-authenticated-user-id':user}:{})}}),bucket)
const post=(path,body,headers)=>send(path,{method:'POST',headers,body:JSON.stringify(body)})
const event=async(code,phase,extra={})=>(await (await post('/desk',{jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'report_exa_search',arguments:{phase,code,...extra}}})).json()).result
const drain=()=>new Promise(resolve=>setImmediate(resolve))
async function start(user,desk,storage=new Map()){
 const nodes=new Map(),$=q=>nodes.get(q)
 const element=(id='')=>{
  const el={children:[],isConnected:true,classList:{toggle(){}},setAttribute(){},querySelector(q){return q==='canvas'?null:{}},
   set innerHTML(html){this.html=html;for(const [,key] of html.matchAll(/id="([^"]+)"/g))element(key)},
   get innerHTML(){return this.html}}
  if(id)nodes.set('#'+id,el)
  return el
 }
 element('account')
 const messages=[],events=[]
 const ctx={window:{addEventListener(){}},document:{addEventListener(){},dispatchEvent:e=>events.push(e.detail)},CustomEvent:class{constructor(type,v){this.detail=v.detail}},
  local:false,names:desks,chosen:'Codex',location:new URL(origin+'/?connect='+desk),
  sessionStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
  navigator:{clipboard:{writeText:async v=>messages.push(v)}},crypto,AbortSignal,URLSearchParams,
  setInterval:f=>{ctx.check=f},clearInterval(){},clearTimeout(){},setTimeout:f=>{ctx.poll=f},
  dlg:{open:true,close(){this.open=false}},panel:(a,b,html)=>{element().innerHTML=html},$,add:(el,tag,text)=>{const x=element();x.textContent=text;el.children.push(x);return x},
  loadBriefs(){},fetch:(path,opt)=>send(path,opt,user),board(){},statusUI(){},focusDesk(){},beacon:{},boot:Date.now(),webWatch:false,liveDeskName:undefined}
 runInNewContext(picker,ctx)
 runInNewContext(controller,ctx)
 await ctx.window.officeAccount.ready()
 await drain()
 runInNewContext(signals,ctx)
 await drain()
 return {ctx,$,messages,events,account:ctx.window.officeAccount,click:async id=>$(id).onclick({currentTarget:$(id)})}
}
const paths=['https://chatgpt.com/','https://claude.ai/code','https://app.devin.ai/login','https://chatgpt.com/']
const setup=['https://chatgpt.com/plugins','https://claude.ai/customize/connectors','https://app.devin.ai/customize?tab=mcps','https://chatgpt.com/plugins']
const check=async(portal,i)=>{
 const {ctx,$,messages,events,account,click}=portal,name=desks[i]
 assert.equal(ctx.chosen,name)
 assert.equal($('#goChat').href,paths[i])
 assert.equal($('#providerLink').href,setup[i])
 assert.equal($('#deskUrl').textContent,origin+'/desk')
 if(i===1||i===2)assert.doesNotMatch($('#accountBody').innerHTML+$('#linkDesk').innerHTML,/sign in with|signin-with|chatgpt\.com/i)
 assert.equal($('#pairState').textContent,'Not paired')
 await click('#testServer')
 assert.match($('#serverStatus').textContent,/Server ready/)
 assert.equal(account.hasPair(name),false)
 assert.equal($('#unlink').hidden,true)
 await click('#makePair')
 await drain()
 assert.match($('#pairState').textContent,/Waiting/)
 const code=messages.at(-1)?.match(/\b[a-f0-9]{32}\b/)?.[0]
 assert.ok(code,'write code was not issued')
 assert.ok(messages.at(-1).includes(name+' desk'))
 assert.equal((await event(code,'check',{requester:'Claude Code'})).isError,true)
 await ctx.check()
 assert.match($('#pairState').textContent,/Waiting/)
 assert.equal((await event(code,'check')).isError,false)
 await ctx.check()
 assert.match($('#pairState').textContent,/Desk reached/)
 assert.equal(events.length,0)
 assert.equal((await event(code,'start',{question:'Test question'})).isError,false)
 await ctx.poll();await drain()
 assert.equal(events[0]?.requester,name)
 assert.equal(events[0]?.phase,'start')
 const source={title:'Public source',url:'https://example.com/test'}
 assert.equal((await event(code,'end',{answer:'Test answer',sources:[source]})).isError,false)
 await ctx.poll();await drain()
 assert.equal(events[1]?.requester,name)
 assert.equal(events[1]?.phase,'end')
 assert.equal(ctx.window.studioFinding.result,'Test answer')
 assert.equal(ctx.window.studioFinding.links[0].url,source.url)
 await ctx.poll()
 assert.equal(events.length,2)
 const view=async (headers,user)=>(await send('/api/exa-status',{headers},user)).json()
 assert.equal((await view({},'unrelated')).answer,undefined)
 assert.equal((await view({'X-Studio-Tab':code})).answer,undefined)
 assert.equal((await view({'X-Studio-Tab':'e'.repeat(64)})).answer,undefined)
 assert.equal((await view(account.headers(),'unrelated')).answer,undefined)
 await click('#unlink')
 assert.equal((await event(code,'check')).isError,true)
 assert.equal(account.hasPair(name),false)
 assert.equal($('#pairState').textContent,'Not paired')
 console.log(account.signed()?'Signed-in':'Guest',name,'routing → pair → check → start → end → display → isolation → disconnect OK')
}
for(const user of ['','test-signed-in']){
 for(const [i,name] of desks.entries()){
  const p=await start(user,name.split(' ')[0].toLowerCase())
  assert.equal(p.account.signed(),!!user)
  await check(p,i)
 }
}
const {ctx,$}=await start('','devin')
for(const i of [1,3,0,2,3,1,2]){
 $('#deskTabs').children[i===3?0:i].onclick()
 assert.equal($('#seatModes').hidden,i!==3&&i!==0)
 if(i===3||i===0)$('#seatModes').children[i===3?1:0].onclick()
 assert.equal(ctx.chosen,desks[i])
 assert.equal($('#goChat').href,paths[i])
}
const ctrl={'X-Studio-Tab':'e'.repeat(64),'X-Studio':'account'}
assert.equal((await post('/api/account?action=issue&desk=Devin',{}, {...ctrl,origin:'https://different.example'})).status,403)
assert.equal((await post('/api/account?action=issue&desk=Devin',{}, {...ctrl,'X-Studio-Tab':'short'})).status,401)
const bridge=await post('/mcp',{jsonrpc:'2.0',id:2,method:'tools/call',params:{name:'exa_studio_status',arguments:{}}},ctrl)
assert.equal((await bridge.json()).result.isError,true)
console.log('Provider switching, invalid reader, origin and native MCP boundaries OK')
const temporary=new Map()
const first=await start('','claude',temporary)
await first.click('#makePair')
const previous=first.messages[0].match(/\b[a-f0-9]{32}\b/)[0]
assert.equal((await event(previous,'check')).isError,false)
const again=await start('','claude',temporary)
assert.equal(again.account.hasPair('Claude Code'),true)
assert.match(again.$('#pairState').textContent,/Desk reached/)
const other=await start('','claude')
assert.equal(other.account.hasPair('Claude Code'),false)
const signedSwitch=await start('different-user','claude',temporary)
assert.equal(signedSwitch.account.hasPair('Claude Code'),false)
await again.click('#unlink')
assert.equal((await event(previous,'check')).isError,true)
console.log('Tab reload, account switch, new visitor and revoked code OK')
// The diagnostics button must never mark an agent as paired, even when the
// transport returns a successful HTTP response with the wrong schema.
for(const reply of [()=>new Response('denied',{status:403}),()=>Response.json({id:1,result:{tools:[]}}),()=>{throw Error('offline')}]){
 ctx.fetch=reply
 await $('#testServer').onclick({currentTarget:$('#testServer')})
 assert.match($('#serverStatus').textContent,/check failed/)
 assert.equal($('#testServer').disabled,false)
 assert.equal($('#pairState').textContent,'Not paired')
}
for(const [i,name] of desks.entries()){
 const p=await start('' ,name.split(' ')[0].toLowerCase())
 let target=''
 p.ctx.window.officeAccount.open=n=>{target=n}
 p.ctx.exaRack={pose:{}}
 p.ctx.window.watchOffice(name)
 await drain()
 assert.equal(p.ctx.window.exaStatusLabel(),'Set up '+name+' to watch live')
 p.ctx.beacon.onclick()
 assert.equal(target,name)
 assert.equal(p.events.length,0)
}
console.log('Missing tools, network failure, retry and each unpaired live link OK')
// All desks in a single visitor session use the same private tab key, but
// have independent writes, independent results and one shared flying robot.
{
 const p=await start('multi-desk','codex')
 const tokens=[]
 for(const [index,name] of desks.slice(0,3).entries()){
  p.$('#deskTabs').children[index].onclick()
  await p.click('#makePair')
  await drain()
  tokens.push(p.messages.at(-1).match(/\b[a-f0-9]{32}\b/)[0])
 }
 const started=await Promise.all(tokens.map((token,i)=>event(token,'start',{question:'Question '+i})))
 assert.ok(started.every(r=>!r.isError))
 await p.ctx.poll();await drain()
 assert.deepEqual(new Set(p.events.map(e=>e.requester)),new Set(desks.slice(0,3)))
 assert.equal(new Set(p.events.map(e=>e.run)).size,3)
 const status=async()=>await (await send('/api/exa-status?all=1',{},'multi-desk')).json()
 assert.equal((await status()).signals.length,3)
 const end=await post('/mcp',{jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'signal_exa_search',arguments:{phase:'end'}}},{'oai-authenticated-user-id':'multi-desk'})
 assert.ok((await end.json()).result.isError)
 assert.equal((await event(tokens[1],'end',{answer:'Lighting report',sources:[{title:'Source',url:'https://example.org'}]})).isError,false)
 await p.ctx.poll();await drain()
 assert.equal(p.events.at(-1).requester,desks[1])
 assert.equal(p.events.at(-1).phase,'end')
 assert.equal((await status()).signals.filter(s=>s.phase==='start').length,2)
 assert.equal((await event(tokens[2],'error')).isError,false)
 await p.ctx.poll();await drain()
 assert.equal(p.events.at(-1).phase,'error')
 await send('/api/account?action=revoke&desk=Codex',{method:'POST',headers:{'X-Studio':'account'}},'multi-desk')
 await p.ctx.poll();await drain()
 assert.equal(p.events.at(-1).phase,'cancel')
 assert.equal((await status()).signals.filter(s=>s.phase==='start').length,0)
 console.log('Three concurrent Exa searches and independent outcomes in a single office passed.')
}

// Entrance + Exa paths must not issue a code, pick a default agent or
// open a third party just because someone visits the public site.
for(const mode of ['1','exa']){
 for(const i of [3,0,1,2]){
  const p=await start('',mode)
  const options=p.$('#pickAgent').children
  assert.equal(options.length,3)
  assert.match(options[0].innerHTML,/Codex \/ GPT/)
  assert.match(options[1].innerHTML,/Claude Code/)
  assert.match(options[2].innerHTML,/Devin/)
  assert.equal(p.$('#goChat'),undefined)
  assert.equal(p.messages.length,0)
  await options[i===3?0:i].onclick()
  assert.equal(p.$('#deskTabs').children.length,3)
  if(i===3)p.$('#seatModes').children[1].onclick()
  assert.equal(p.ctx.chosen,desks[i])
  assert.equal(p.$('#goChat').href,paths[i])
  assert.equal(p.$('#providerLink').href,setup[i])
  assert.match(p.$('#linkDesk').innerHTML,/https:\/\/mcp\.exa\.ai\/mcp\?login/)
  if(mode==='exa')assert.equal(p.$('#liveSteps').open,true)
  if(i===0||i===3)assert.ok(p.$('#linkDesk').innerHTML.includes('return_to=%2F%3Fconnect%3D'+desks[i].toLowerCase()))
  assert.equal(p.$('#pairState').textContent,'Not paired')
  assert.equal(p.messages.length,0)
 }
}
const guest=await start('','1')
await guest.click('#exploreGuest')
assert.equal(guest.ctx.dlg.open,false)
assert.equal(guest.messages.length,0)
const regular=await start('','gpt')
assert.equal(regular.ctx.chosen,'ChatGPT')
assert.equal(regular.$('#goChat').textContent,'Open ChatGPT')
await regular.click('#makePair')
const chatCode=regular.messages.at(-1).match(/\b[a-f0-9]{32}\b/)[0]
assert.equal((await event(chatCode,'check')).isError,false)
await regular.ctx.check()
regular.$('#seatModes').children[0].onclick()
assert.equal(regular.$('#pairState').textContent,'Not paired')
assert.equal(regular.$('#goChat').textContent,'Open ChatGPT for Codex')
assert.match(regular.$('#linkDesk').innerHTML,/Work in, then Cloud/)
await regular.click('#makePair')
const cloudCode=regular.messages.at(-1).match(/\b[a-f0-9]{32}\b/)[0]
assert.notEqual(chatCode,cloudCode)
assert.equal((await event(cloudCode,'check')).isError,false)
await regular.click('#unlink')
assert.equal((await event(cloudCode,'check')).isError,true)
assert.equal((await event(chatCode,'check')).isError,false)
assert.equal(regular.account.checked('ChatGPT'),true)
assert.equal(regular.account.hasPair('Codex'),false)
console.log('Welcome, guest mode, all four Exa routes and independent ChatGPT/Codex grants passed')
