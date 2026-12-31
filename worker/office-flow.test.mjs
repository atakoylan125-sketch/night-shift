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
 assert.equal((await send('run',task(),web)).status,403)
 assert.equal((await send('run',task(),here,undefined,{host:'localhost:9999'})).status,403)
 assert.equal((await send('run',task(),here,undefined,{'content-type':'text/plain'})).status,403)
 assert.equal((await send('run',task('constructor'))).status,400)
 assert.equal((await send('run',task('sh'))).status,400)
 assert.equal((await send('run',{...task(),question:'x'.repeat(5001)})).status,400)
 assert.equal(calls.length,0)
})
test('Hosted pages cannot pair, log in, or submit a desktop task',async t=>{
 const {send,calls}=await office(t)
 for(const path of ['claim','login','status','run','search','stop','link']){
  assert.equal((await send(path,task(),web)).status,403)
 }
 assert.equal((await send('link',{})).status,404)
 assert.equal(calls.length,0)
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
 assert.equal((await send('search',{...task(),personal:true},web)).status,403)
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

test('Only the selected provider is checked. Seats can share it without crossing prompts or stops',async t=>{
 const ids=[],resolve=new Map()
 const {send}=await office(t,{call:async(a,mode,body,signal)=>{
  ids.push(a)
  if(mode==='check')return a==='Claude Code'?'ready':'missing'
  const data=JSON.parse(body.split('\n').at(-2))
  assert.equal(data.instructions,'Short answers')
  assert.equal(data.role,'Research')
  return new Promise((done,reject)=>{
   resolve.set(data.question,done)
   signal.addEventListener('abort',()=>reject(new Error('Canceled')))
  })
 }})
 const agent='Claude Code'
 assert.equal((await send('status',{agent})).state,'ready')
 assert.deepEqual(ids,[agent])
 const a={...task(agent),seat:'Codex',role:'Research',instructions:'Short answers',question:'A'}
 const b={...a,seat:'Devin',id:crypto.randomUUID(),question:'B'}
 const r1=send('run',a),r2=send('run',b)
 await new Promise(r=>setImmediate(r))
 assert.equal(resolve.size,2)
 assert.equal((await send('stop',{...a,id:b.id})).status,409)
 assert.equal((await send('stop',a)).confirmed,true)
 resolve.get('B')({answer:'B done'})
 assert.equal((await r2).answer,'B done')
 assert.notEqual((await r1).status,200)
 assert.deepEqual(ids,[agent,agent,agent,agent,agent])
})
test('Selected provider is rechecked before a task and no credentials are inferred from an unavailable app',async t=>{
 for(const state of ['login','missing','metered','unknown']){
  const {send}=await office(t,{call:async(_,mode)=>{assert.equal(mode,'check');return state}})
  assert.equal((await send('status',{agent:'Codex'})).state,state)
  assert.equal((await send('run',task())).status,409)
 }
})
test('Local session unlock and streamed provider events are scoped to the selected task',async t=>{
 const {createServer}=await import('node:http')
 const {once}=await import('node:events')
 const {handler,localKey}=makeOffice({
  search:async q=>({text:q,links:[]}),
  call:async(a,m,txt,signal,spawn,start)=>{
   if(m==='check')return 'ready'
   start();return {answer:'Test reply'}
  }
 })
 const server=createServer(handler).listen(0,'127.0.0.1')
 await once(server,'listening')
 t.after(()=>server.close())
 const {request}=await import('node:http')
 const post=(path,body,headers={})=>new Promise((resolve,reject)=>{
  const req=request({host:'127.0.0.1',port:server.address().port,path:'/desk-api/'+path,method:'POST',
   headers:{host:'127.0.0.1:48764',origin:here,'content-type':'application/json','x-night-access':'session',accept:'application/x-ndjson',...headers}},res=>{
    let raw=''
    res.on('data',d=>raw+=d)
    res.on('end',()=>resolve({code:res.statusCode,lines:raw.trim().split('\n').map(s=>JSON.parse(s)),cookie:res.headers['set-cookie']?.[0]}))
   });req.on('error',reject);req.end(JSON.stringify(body))
 })
 const d=task()
 assert.equal((await post('status',d)).code,401)
 const u=await post('unlock',{}, {'x-night-access':localKey})
 assert.match(u.cookie,/HttpOnly; SameSite=Strict/)
 const cookie=u.cookie.split(';')[0]
 assert.equal((await post('status',d,{cookie,origin:web})).code,403)
 for(const [path,phase] of [['search','search'],['run','work']]){
  const res=await post(path,d,{cookie})
  assert.equal(res.code,200);assert.deepEqual(res.lines[0],{phase,id:d.id})
  assert.equal(res.lines[1].answer||res.lines[1].text,path==='run'?'Test reply':d.question)
 }
})
