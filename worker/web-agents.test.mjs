import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {runInNewContext} from 'node:vm'
import {devinWeb} from './devin-web.mjs'
const code=await readFile('public/web-agents.js','utf8')
const office='https://night-shift.atakoylan.chatgpt.site'
const devKey='cog_mock_service_key_only'
function storage(){
 const map=new Map()
 return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)}
}
function client(send,sessionStorage=storage(),entries=new Map(),search='',localStorage=storage()){
 const requests=[]
 const indexedDB={open(){
  const r={result:{close(){},transaction(){
   const tx={objectStore:()=>({
    get:k=>({result:entries.get(k)}),
    put:(v,k)=>{entries.set(k,structuredClone(v));return {}},
    delete:k=>{entries.delete(k);return {}},clear:()=>{entries.clear();return {}}
   })}
   queueMicrotask(()=>tx.oncomplete())
   return tx
  }}}
  queueMicrotask(()=>r.onsuccess())
  return r
 }}
 let redirected
 const c={crypto,URL,URLSearchParams,AbortSignal,TextEncoder,TextDecoder,sessionStorage,indexedDB,localStorage,addEventListener(){},
  location:{...{hostname:'night-shift.atakoylan.chatgpt.site',origin:office,search,pathname:'/'},assign:url=>{redirected=new URL(url)}},
  history:{replaceState(a,b,url){assert.equal(url,'/');c.location.search=''}},
  fetch:async(url,options)=>{requests.push({url,options});return send(url,options)}}
 c.window=c
 runInNewContext(code,c)
 return {c,entries,sessionStorage,api:c.webAgents,redirect:()=>redirected,requests}
}
test('Old credentials and callback state are discarded without exchanging a code or removing Exa',async()=>{
 const noNetwork=()=>assert.fail('No account request')
 const a=client(noNetwork)
 await a.api.init()
 await a.api.connect('exa',{key:'optional_test_key'},true)
 a.entries.set('router',{retired:true})
 a.sessionStorage.setItem('night-sign-in-v1','old sign-in')
 a.c.localStorage.setItem('night-router-cost','yes')
 a.c.localStorage.setItem('night-free','yes')
 const next=client(noNetwork,a.sessionStorage,a.entries,'?nsstate=old&code=old',a.c.localStorage)
 await next.api.init()
 assert.equal(next.entries.has('router'),false)
 assert.equal(next.sessionStorage.getItem('night-sign-in-v1'),null)
 assert.equal(next.c.localStorage.getItem('night-router-cost'),null)
 assert.equal(next.c.localStorage.getItem('night-free'),null)
 assert.equal(next.c.location.search,'')
 assert.equal(next.redirect(),undefined)
 assert.equal(next.api.exa(),'optional_test_key')
 assert.equal(next.requests.length,0)
})
test('Only paired chats can handle browser research at the GPT and Claude desks',async()=>{
 const a=client(()=>assert.fail('No provider request'))
 await a.api.init()
 assert.equal(a.api.authorize,undefined)
 for(const n of ['ChatGPT','Codex','Claude Code']){
  assert.equal(a.api.connected(n),false)
  await assert.rejects(a.api.run(n,'hello','',{}),/paired chat/)
 }
 await assert.rejects(a.api.connect('router',{},true),/Unknown account/)
 assert.equal(a.requests.length,0)
})
test('Devin reopens using its own verification endpoint only and disconnect clears it',async()=>{
 const send=(url,opts)=>{
  assert.equal(url,'/api/devin');assert.equal(JSON.parse(opts.body).action,'check')
  return Response.json({ok:true})
 }
 const a=client(send);await a.api.init()
 await a.api.connect('devin',{org:'org_test',key:devKey},true)
 const b=client(send,storage(),a.entries);await b.api.init()
 assert.equal(b.api.connected('Devin'),true)
 assert.equal(b.api.connected('Codex'),false)
 await b.api.forget('devin')
 assert.equal(b.entries.size,0)
})
test('An optional personal Exa connection is isolated and forgettable',async()=>{
 const a=client(()=>assert.fail('No automatic search'))
 await a.api.connect('exa',{key:'optional_test_key'},true)
 assert.equal(a.api.personal(),true)
 assert.equal(a.api.connected('Codex'),false)
 await a.api.forget('exa');assert.equal(a.api.personal(),false)
 assert.equal(a.entries.size,0)
})
test('Stateless Devin adapter only permits its own origin, consented starts and fixed session URLs',async()=>{
 const history=[]
 const send=async(url,o)=>{
  history.push([url,o.method])
  assert.equal(o.headers.Authorization,'Bearer '+devKey)
  if(o.method==='POST')assert.deepEqual(JSON.parse(o.body),{prompt:'film'})
  return Response.json({session_id:'devin-mock',status:'running',extra:'not forwarded'})
 }
 const call=(body,origin=office)=>{
  const text=JSON.stringify({org:'org_test',key:devKey,...body})
  return devinWeb(new Request(office+'/api/devin',{method:'POST',body:text,headers:{origin,'x-studio':'devin-task','content-type':'application/json','content-length':String(text.length)}}),send)
 }
 assert.equal((await call({action:'check'},'https://example.org')).status,403)
 assert.equal((await call({action:'start',prompt:'film'})).status,400)
 assert.equal((await call({action:'status',session:'../secrets'})).status,400)
 assert.equal(history.length,0)
 assert.deepEqual(await (await call({action:'check'})).json(),{ok:true})
 assert.deepEqual(await (await call({action:'start',prompt:'film',approved:true})).json(),{session:'devin-mock',status:'running'})
 assert.equal((await call({action:'status',session:'devin-mock'})).status,200)
 assert.deepEqual(history.map(x=>x[1]),['GET','POST','GET'])
 assert.equal(history[1][0],'https://api.devin.ai/v3/organizations/org_test/sessions')
})
test('Devin eligibility check never starts a cloud session and the result links to the actual desk',async()=>{
 const phases=[]
 const a=client((url,opt)=>{
  assert.equal(url,'/api/devin');const body=JSON.parse(opt.body)
  if(body.action==='check')return Response.json({ok:true})
  assert.equal(body.action,'start')
  return Response.json({session:'devin-mock',status:'suspended'})
 })
 await a.api.connect('devin',{org:'org_test',key:devKey},false)
 await assert.rejects(a.api.run('Devin','film','',{approved:false}),/confirmation/)
 assert.equal(a.requests.length,1)
 const out=await a.api.run('Devin','film','',{signal:new AbortController().signal,approved:true,progress:evt=>phases.push(evt)})
 assert.match(out.answer,/suspended/)
 assert.equal(phases[0].url,'https://app.devin.ai/sessions/devin-mock')
})
test('Public connection screen has no install, download or machine access requirements',async()=>{
 const src=await readFile('public/connect.js','utf8')
 assert.doesNotMatch(src,/download|127\.0\.0\.1|\.zip|terminal|install /i)
 assert.match(src,/Exa account · Optional/)
 assert.match(src,/Pair your chat/)
 assert.match(src,/ChatGPT.*Codex.*Claude Code.*Devin/)
})
test('The browser UI wakes on connection, awaits approval, animates only real calls, then disconnects',async()=>{
 const elements=new Map(),memory=new Map(),events=[],sent=[]
 const tick=()=>new Promise(r=>setImmediate(r))
 const $=k=>elements.get(k)
 function node(id){
  const e={isConnected:true,dataset:{},classList:{toggle(){},add(){}},append(){},setAttribute(k,v){this[k]=v},querySelector(){return this.span??=node()},focus(){},textContent:'',value:'',replaceChildren(){},
   click(){if(!this.disabled)return this.onclick?.()}}
  if(id)elements.set('#'+id,e)
  return e
 }
 node('newTask');node('account')
 let signed=false,confirm=false,finish
 const w={jobs:[],crypto,AbortSignal,AbortController,URL,URLSearchParams,chosen:'Codex',local:false,dlg:{open:false},innerWidth:1200,
  location:{origin:office,hash:'',search:'',pathname:'/'},addEventListener(){},confirm:()=>confirm,localStorage:{getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)},
  $,add(parent,type,text){const n=node();n.textContent=text;return n},
  firstSeat:n=>['Codex','ChatGPT'].includes(n),chatStatus:()=> 'off',statusUI(){},showSeat(){},
  activeJob:n=>w.jobs.find(j=>j.active&&j.agent===n),focusDesk(n){w.chosen=n;w.dlg.open=false},
  panel(_,__,html){w.dlg.open=true;for(const m of html.matchAll(/id="([^"]+)"/g))node(m[1])},
  document:{dispatchEvent:e=>events.push(e.detail)},CustomEvent:class{constructor(_,d){this.detail=d.detail}},
  webAgents:{init:async()=>{},connected:n=>signed&&n==='Devin',personal:()=>true,exa:()=> 'only-exa',
   run(n,question,src,opts){sent.push([n,question,src,opts.approved]);return new Promise(resolve=>{finish=resolve})}},
  nightSearch:{async search(q,opt){sent.push(['exa',opt.key]);return {links:[],text:'real evidence'}}},
  fetch(){assert.fail('No computer or owner proxy')}}
 w.window=w
 runInNewContext(await readFile('public/direct.js','utf8'),w)
 await tick()
 assert.equal(w.deskReady('Codex'),false)
 const chats=[]
 w.webChat={paired:n=>n==='ChatGPT',show:(n,text)=>chats.push([n,text])}
 w.openTask('Codex')
 $('#brief').value='A research question'
 $('#submit').click();await tick()
 assert.deepEqual(chats,[['ChatGPT','A research question']])
 assert.equal(w.jobs.length,0)
 signed=true;w.refreshDesks()
 assert.equal(w.deskReady('Codex'),true);assert.equal(w.deskReady('Claude Code'),false)
 assert.equal(w.deskReady('Devin'),true)
 w.openTask('Devin')
 $('#brief').value='My question'
 $('#submit').click();await tick()
 assert.equal(sent.length,0)
 confirm=true
 $('#personal').onchange({target:{checked:true}})
 $('#submit').click();await tick()
 assert.deepEqual(sent,[['exa','only-exa'],['Devin','My question','real evidence',true]])
 assert.equal(w.activeJob('Devin').phase,'Working');assert.equal(w.activeJob('Codex'),undefined)
 assert.deepEqual(events.map(e=>e.phase),['start','end'])
 finish({answer:'Result'});await tick()
 assert.equal(w.jobs[0].answer,'Result');assert.equal(w.jobs[0].active,false);assert.equal(w.deskReady('Devin'),true)
 signed=false;w.refreshDesks();assert.equal(w.deskReady('Devin'),false)
 assert.equal(w.deskReady('Codex'),true)
})
