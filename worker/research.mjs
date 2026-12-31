const note={type:'string',minLength:1,maxLength:160}
const link={type:'object',properties:{title:note,url:{type:'string',maxLength:1200}},required:['title','url'],additionalProperties:false}
function safeLink(item){
 if(!item||Object.keys(item).some(k=>!['title','url'].includes(k))||!valid(item.title)||typeof item.url!=='string'||item.url.length>1200)return false
 try{const u=new URL(item.url);return u.protocol==='https:'&&!u.username&&!u.password}catch{return false}
}
const valid=(value,n=160)=>typeof value==='string'&&value.trim().length>0&&value.length<=n
import {desks,account,resolve,sameOrigin} from './desk.mjs'
const tools=[
 {name:'exa_studio_status',description:'Read the latest Exa search activity in Night Shift. Does not run a search.',inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:true}},
 {name:'signal_exa_search',description:'Signal a real Exa search in Night Shift. Set requester on start to the requesting desk, defaulting to Codex. Call with start immediately before using Exa, then end or error afterwards. Optionally share a short English question on start, then an English answer and public HTTPS sources on end. Do not include private information or credentials. Does not itself run a search.',inputSchema:{type:'object',properties:{phase:{type:'string',enum:['start','end','error']},requester:{type:'string',enum:desks},question:note,answer:{...note,maxLength:450},sources:{type:'array',maxItems:3,items:link},run:{type:'string',maxLength:64}},required:['phase'],additionalProperties:false},annotations:{readOnlyHint:false,destructiveHint:false,openWorldHint:false}}
]
const {requester:unused,...fields}=tools[1].inputSchema.properties
const remote=[{name:'report_exa_search',description:'Send the current user’s Exa activity to their Night Shift desk. Use the private shift code supplied by the user in this chat. Check verifies the desk without any search. Start only immediately before a real Exa call. On end send a short English answer and public HTTPS sources. On failure send error. Do not repeat the code in messages. Cannot read data or run searches.',
 inputSchema:{type:'object',properties:{...fields,phase:{type:'string',enum:['check','start','end','error']},code:{type:'string',minLength:32,maxLength:32}},required:['phase','code'],additionalProperties:false},annotations:{readOnlyHint:false,destructiveHint:false,openWorldHint:false}}]
const reply=value=>Response.json(value,{headers:{'Cache-Control':'private, no-store'}})
async function read(bucket,key){
 const file=await bucket.get(key)
 if(file){
  const data=await file.json()
  if(Date.now()-data.at<120000)return {...data,age:Date.now()-data.at}
 }
 return {phase:'idle'}
}
export async function research(request,bucket){
 const path=new URL(request.url).pathname,external=path==='/desk'
 if(request.headers.has('origin')&&!sameOrigin(request)&&request.method==='POST')return new Response(null,{status:403})
 const user=request.headers.get('oai-authenticated-user-id')
 let folder='studio/'+encodeURIComponent(user)+'/'
 if(path==='/api/account')return account(request,bucket,user,folder)
 if(!external)return localRequest()
 return rpc()
 async function localRequest(){
 const key=folder+'search.json'
 if(path==='/api/exa-watch'&&request.method==='POST'){
  if(!user||!sameOrigin(request)||request.headers.get('X-Studio')!=='watch'||!bucket)return new Response(null,{status:403})
  await bucket.put(folder+'watch.json',JSON.stringify({at:Date.now()}))
  return reply({ok:true})
 }
 if(path==='/api/exa-status'&&!user)return reply({phase:'offline'})
 if(path==='/api/exa-status'&&request.method==='GET')return reply(bucket?await read(bucket,key):{phase:'offline'})
 if(path!=='/mcp')return new Response(null,{status:405})
 return rpc()
 }
 async function rpc(){
 if(request.method!=='POST')return new Response(null,{status:405,headers:{Allow:'POST'}})
 if(Number(request.headers.get('content-length'))>32768)return new Response(null,{status:413})
 let req
 try{
  const reader=request.body.getReader(),decode=new TextDecoder()
  let raw='',size=0
  while(true){
   const {done,value}=await reader.read()
   if(done)break
   size+=value.byteLength
   if(size>32768){reader.cancel();return new Response(null,{status:413})}
   raw+=decode.decode(value,{stream:true})
  }
  req=JSON.parse(raw+decode.decode())
 }catch{}
 const id=req?.id??null
 const ok=result=>reply({jsonrpc:'2.0',id,result})
 const err=(code,message)=>reply({jsonrpc:'2.0',id,error:{code,message}})
 if(!req||req.jsonrpc!=='2.0'||typeof req.method!=='string')return err(-32600,'Invalid request')
 const {method,params}=req,capabilities={tools:{}}
 if(method==='server/discover')return ok({supportedVersions:['2026-07-28'],capabilities})
 if(method==='initialize')return ok({protocolVersion:params?.protocolVersion||'2025-06-18',capabilities,serverInfo:{name:'night-shift',title:'Night Shift',version:'1.0.1'}})
 if(method.startsWith('notifications/'))return new Response(null,{status:202})
 if(method==='ping')return ok({})
 if(method==='tools/list')return ok({tools:external?remote:tools})
 if(method!=='tools/call')return err(-32601,'Unknown method')
 const result=(text,isError=false)=>ok({content:[{type:'text',text}],isError})
 if(!bucket)return result('Studio storage unavailable.',true)
 let grant
 if(external){
  if(params?.name!=='report_exa_search')return result('Unknown tool.',true)
  const args=params.arguments||{}
  grant=await resolve(bucket,args.code)
  if(!grant)return result('Use a current shift code from My office.',true)
  if(args.phase==='check')return result('Night Shift received the check for '+grant.desk+'. No search was run.')
  if(args.requester!==undefined)return result('The code selects the desk.',true)
  if(args.phase==='start'&&!valid(args.question))return result('Send a short English question.',true)
  if(args.phase==='end'&&(!valid(args.answer,450)||!args.sources?.length))return result('Provide an answer and at least one public source, or send error.',true)
  folder=grant.folder
  delete args.code
  args.requester=grant.desk
 }else if(!user)return result('Use the authenticated studio connection.',true)
 const key=folder+'search.json'
 if(params?.name==='exa_studio_status'){
  const state=await read(bucket,key)
  const watch=await read(bucket,folder+'watch.json')
  if(watch.age<45000)state.watching=true
  return result(JSON.stringify(state))
 }
 if(!external&&params?.name!=='signal_exa_search')return result('Unknown tool.',true)
 const {phase,requester,question,answer,sources,run}=params.arguments||{}
 if(!['start','end','error'].includes(phase)||Object.keys(params.arguments).some(k=>!['phase','requester','question','answer','sources','run'].includes(k))||
    (requester!==undefined&&!desks.includes(requester)))return result('Expected a search phase and optional agent name.',true)
 if((question!==undefined&&(phase!=='start'||!valid(question)))||
    (answer!==undefined&&(phase!=='end'||!valid(answer,450)))||
    (sources!==undefined&&(phase!=='end'||!Array.isArray(sources)||sources.length>3||!sources.every(safeLink))))return result('Invalid research note.',true)
 const file=await bucket.get(key)
 const raw=await file?.json()
 const recent=raw&&Date.now()-raw.at<120000?raw:null
 if(phase==='start'&&recent?.phase==='start')return result('Another search is running. Wait for it to finish.',true)
 if(phase!=='start'&&(file?.customMetadata?.channel||'native')!==(grant?.id||'native'))return result('This search belongs to another connection.',true)
 const previous=phase==='start'?null:recent||{phase:'idle'}
 if(previous?.phase==='idle')return result('No recent Exa signal.',true)
 if(previous&&previous.phase!=='start'||run!==undefined&&run!==previous?.run)return result('This search is no longer active.',true)
 const desk=previous?previous.requester||'Codex':requester||'Codex'
 if(requester&&requester!==desk)return result('This search belongs to another agent.',true)
 const data={run:previous?.run||crypto.randomUUID(),phase,at:Date.now(),requester:desk}
 if(question||previous?.question)data.question=question||previous.question
 if(answer)data.answer=answer
 if(sources?.length)data.sources=sources
 const onlyIf=file?{etagMatches:file.etag}:{etagDoesNotMatch:'*'}
 const saved=await bucket.put(key,JSON.stringify(data),{onlyIf,customMetadata:{channel:grant?.id||'native'}})
 if(!saved)return result('Desk changed. Check your task before trying again.',true)
 return result('Studio received Exa '+phase+'.')
}
}
