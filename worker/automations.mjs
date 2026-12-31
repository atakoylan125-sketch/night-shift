// The scheduler lives with the caller. Nothing in this module executes a task,
// fetches a supplied URL, reads a provider account or starts a paid search.
import {desks, sameOrigin, scope} from './desk.mjs'
import {day, inactive, historyTTL} from './retention.mjs'
const json=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})
const fail=(error,status=400)=>json({error},status)
const keyPattern=/^ns_[a-f0-9]{64}$/
const hex=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('')
const ownerId=who=>scope('member:'+who)
const events=['check','start','progress','complete','error']
const string=maxLength=>({type:'string',minLength:1,maxLength})
export function reportingTool(external){
 const credentials=external?{token:{...string(67),description:'Private write-only key for this connection. Omit if supplied in the server headers.'}}:{connection:{...string(36),description:'Connection ID from your Automations panel.'}}
 return {name:'report_automation',description:'Report only real updates from a user-configured automation to its Night Shift desk. Use check to verify the connection. For each execution use a unique runId, kept unchanged for start, progress and complete or error. Set exa to true only when using Exa. Send only short non-sensitive summaries. Never include secrets in messages. Does not execute tasks or searches.',
 inputSchema:{type:'object',properties:{...credentials,event:{type:'string',enum:events},runId:string(100),task:string(120),message:string(1200),url:string(1000),exa:{type:'boolean'},seq:{type:'integer',minimum:1,maximum:2147483647}},required:external?['event']:['event','connection'],additionalProperties:false},
 annotations:{readOnlyHint:false,destructiveHint:false,openWorldHint:false}}
}
async function body(req){
 if(!req.body||Number(req.headers.get('content-length'))>16384)return null
 const reader=req.body.getReader(),decoder=new TextDecoder()
 let size=0,raw=''
 try{
  for(;;){
   const {done,value}=await reader.read()
   if(done)break
   if((size+=value.length)>16384){await reader.cancel();return null}
   raw+=decoder.decode(value,{stream:true})
  }
  const parsed=JSON.parse(raw+decoder.decode())
  return parsed&&typeof parsed==='object'&&!Array.isArray(parsed)?parsed:null
 }catch{return null}
}
function validText(s,n){
 return typeof s==='string'&&s.trim()&&s.length<=n&&!/[\u0000-\u0008\u000b-\u001f\u007f]|ns_[a-f0-9]{64}|\b(?:sk-|ghp_)[\w-]{20,}|\bBearer\s+\S+/i.test(s)
}
const safeUrl=s=>{
 try{
  const u=new URL(s)
  return validText(s,1000)&&/^https:\/\//.test(s)&&!u.username&&!u.password&&u.protocol==='https:'
 }catch{return false}
}
async function manage(req,db){
 const who=req.headers.get('oai-authenticated-user-id')
 const device=req.headers.get('X-Night-Office')
 if(req.headers.get('X-Studio')!=='automations')return fail('Open Automations in Night Shift.',403)
 if(!who&&!/^[0-9a-f]{64}$/.test(device||''))return fail('Private office unavailable.',401)
 const owner=who?await ownerId(who):await scope('device:'+device),now=Date.now()
 const sql=(s,...args)=>db.prepare(s).bind(...args)
 if(req.method==='GET'){
  const [links,runs]=await db.batch([
   sql('SELECT id,desk,label,created,checked FROM connectors WHERE owner=? AND revoked IS NULL AND (created>? OR checked>?) ORDER BY created DESC',owner,now-inactive,now-inactive),
   sql(`SELECT c.id AS link,c.label,c.desk AS agent,r.external AS runId,r.task,r.updated,r.started,r.exa,r.message,r.url,
       CASE WHEN r.state='running' AND r.updated<? THEN 'stale' ELSE r.state END AS status
       FROM runs r JOIN connectors c ON c.id=r.connector
       WHERE c.owner=? AND r.updated>? ORDER BY (r.state='running' AND r.updated>=?) DESC,r.updated DESC,r.id DESC LIMIT 100`,now-day,owner,now-historyTTL,now-day)
  ])
  return json({signedIn:!!who,links:links.results,runs:runs.results,now})
 }
 if(req.method!=='POST'||!sameOrigin(req))return fail('Use this office to manage connections.',403)
 const data=await body(req)
 if(!data)return fail('Invalid request.')
 const {action,id,desk,label}=data
 if(action==='create'){
  if(!desks.includes(desk)||!validText(label,60)||/[\r\n]/.test(label))return fail('Choose a desk and a name up to 60 characters.')
  const token='ns_'+hex(),newId=crypto.randomUUID()
  const row=await sql(`INSERT INTO connectors(id,owner,desk,label,digest,created)
   SELECT ?,?,?,?,?,? WHERE (SELECT count(*) FROM connectors)<2000 AND (SELECT count(*) FROM connectors WHERE owner=? AND revoked IS NULL)<12
   AND NOT EXISTS(SELECT 1 FROM connectors WHERE owner=? AND revoked IS NULL AND desk=? AND label=? COLLATE NOCASE)
   RETURNING id`,newId,owner,desk,label.trim(),await scope(token),now,owner,owner,desk,label.trim()).first()
  return row?json({id:newId,token}):fail('Check the name and 12-link limit. If the studio is full, try later.',409)
 }
 if(!validText(id,36))return fail('Select a connection.')
 if(action==='rotate'){
  const token='ns_'+hex()
  const row=await sql('UPDATE connectors SET digest=?,checked=? WHERE id=? AND owner=? AND revoked IS NULL AND (created>? OR checked>?) RETURNING id',await scope(token),now,id,owner,now-inactive,now-inactive).first()
  return row?json({id,token}):fail('Connection unavailable.',404)
 }
 if(action==='revoke'){
  const [record]=await db.batch([
   sql('UPDATE connectors SET revoked=?,digest=NULL WHERE id=? AND owner=? AND revoked IS NULL RETURNING id',now,id,owner),
   sql("UPDATE runs SET state='stopped',updated=? WHERE connector IN (SELECT id FROM connectors WHERE id=? AND owner=? AND revoked IS NOT NULL) AND state='running'",now,id,owner),
   sql('DELETE FROM connectors WHERE owner=? AND revoked IS NOT NULL AND id NOT IN (SELECT id FROM connectors WHERE owner=? AND revoked IS NOT NULL ORDER BY revoked DESC LIMIT 20)',owner,owner)
  ])
  return record.results.length?json({revoked:true}):fail('Connection unavailable.',404)
 }
 if(action==='clear'){
  await sql("DELETE FROM runs WHERE connector IN (SELECT id FROM connectors WHERE owner=? AND id=?) AND (state!='running' OR updated<?)",owner,id,now-day).run()
  return json({cleared:true})
 }
 return fail('Unknown action.')
}
function invalid(data){
 const {runId,task,message,event,url,exa,seq}=data
 if(!events.includes(event)||Object.keys(data).some(k=>!['runId','task','message','event','url','exa','seq'].includes(k)))return 'Use check, start, progress, complete or error and the documented fields.'
 if(event==='check')return Object.keys(data).length===1?'':'Send check alone.'
 if(typeof runId!=='string'||!/^[A-Za-z0-9_:.@+-]{1,100}$/.test(runId)||keyPattern.test(runId))return 'Use a unique runId with up to 100 letters, digits or . _ : @ + -'
 if(task!==undefined&&!validText(task,120)||message!==undefined&&!validText(message,1200))return 'Send a short task (120 characters) and message (1200 characters). Do not send credentials.'
 if(url!==undefined&&!safeUrl(url))return 'Only public HTTPS links are supported.'
 if(exa!==undefined&&typeof exa!=='boolean')return 'exa must be true or false.'
 if(seq!==undefined&&(!Number.isInteger(seq)||seq<1||seq>2147483647))return 'seq must be a positive integer.'
 return ''
}
const denied=()=>fail('Invalid or disconnected link.',401)
async function report(db,auth,data){
 const reason=invalid(data)
 if(reason)return fail(reason)
 const now=Date.now(),where=auth.native?'id=? AND owner=?':'digest=?'
 const keys=auth.native?[auth.connection,await ownerId(auth.user)]:[await scope(auth.token)]
 const sql=(s,...v)=>db.prepare(s).bind(...v)
 // Check the credential again in the actual write, including on token rotation.
 const match='SELECT id FROM connectors WHERE revoked IS NULL AND (created>? OR checked>?) AND '+where
 const args=[now-inactive,now-inactive,...keys]
 const {event,runId,seq,task,message,url,exa}=data
 if(event==='check'){
  const row=await sql('UPDATE connectors SET checked=? WHERE id IN ('+match+') RETURNING id',now,...args).first()
  return row?json({ok:true,event}):denied()
 }
 const link=await sql(match,...args).first()
 if(!link)return denied()
 const status=event==='complete'?'done':event==='error'?'failed':'running'
 const another=event==='progress'
 const terminal=status!=='running'
 const statements=[]
 if(!another){
  // A result-only webhook is valid. It never synthesizes a running state.
  statements.push(sql(`INSERT INTO runs(connector,external,task,state,message,url,exa,started,updated,seq)
   SELECT id,?,COALESCE(?,label),?,?,?,?,?,?,? FROM connectors
   WHERE id=? AND id IN (${match}) AND (SELECT count(*) FROM runs)<12000 AND
   (?=1 OR (SELECT count(*) FROM runs WHERE connector=? AND state='running' AND updated>=?)<6)
   ON CONFLICT(connector,external) DO NOTHING RETURNING id`,
   runId,task?.trim()??null,status,message?.trim()||'',url||'',+!!exa,now,now,seq||0,link.id,...args,+terminal,link.id,now-day))
 }
 if(another||terminal){
  statements.push(sql(`UPDATE runs SET state=?,message=?,url=?,exa=MAX(exa,?),updated=?,seq=COALESCE(?,seq)
   WHERE connector=? AND external=? AND state='running' AND updated>? AND connector IN (${match})
   AND (? IS NULL OR seq<?) RETURNING id`,status,message?.trim()||'',url||'',+!!exa,now,seq??null,link.id,runId,now-historyTTL,...args,seq??null,seq??null))
 }
 statements.push(sql(`UPDATE connectors SET checked=? WHERE id=? AND id IN (${match})
   AND EXISTS (SELECT 1 FROM runs WHERE connector=? AND external=? AND updated=?)`,now,link.id,...args,link.id,runId,now))
 statements.push(sql('SELECT state,seq FROM runs WHERE connector=? AND external=? AND updated>? AND connector IN ('+match+')',link.id,runId,now-historyTTL,...args))
 statements.push(sql(`DELETE FROM runs WHERE connector=? AND id IN (
   SELECT id FROM runs WHERE connector=? AND (state!='running' OR updated<?) ORDER BY updated DESC,id DESC LIMIT -1 OFFSET 50)`,link.id,link.id,now-day))
 const result=await db.batch(statements)
 const row=result.at(-2).results[0]
 if(!row){
  if(!await sql(match,...args).first())return denied()
  return another?fail('Send start before progress.',409):fail('Connection or studio capacity reached. Retry later with a fresh run ID.',429)
 }
 const changed=result.slice(0,-3).some(r=>r.results.length)
 if(!changed&&row.state!==status)return fail('This run ended. Use a new runId for another execution.',409)
 if(!changed&&terminal===false&&seq&&seq<row.seq)return fail('Out-of-order update.',409)
 return json({ok:true,event,duplicate:!changed})
}
function headerKey(req){
 return req.headers.get('X-Night-Key')||req.headers.get('Authorization')?.replace(/^Bearer /i,'')
}
export async function reportRpc(req,db,external,input){
 if(!db)return fail('Automation storage unavailable.',503)
 if(!input||typeof input!=='object'||Array.isArray(input))return fail('Invalid arguments.')
 const {connection,token,...data}=input
 try{
  if(external){
   const key=token||headerKey(req)
   if(connection!==undefined||!keyPattern.test(key||''))return denied()
   return await report(db,{token:key},data)
  }
  const user=req.headers.get('oai-authenticated-user-id')
  if(token!==undefined||!user||!validText(connection,36))return denied()
  return await report(db,{native:true,user,connection},data)
 }catch{return fail('Could not save this event. Retry with the same runId.',503)}
}
export async function automations(req,db){
 if(!db)return fail('Automation storage unavailable.',503)
 if(req.headers.has('origin')&&!sameOrigin(req))return fail('Origin rejected.',403)
 try{
  if(new URL(req.url).pathname==='/api/automations')return await manage(req,db)
  if(req.method!=='POST')return fail('Use POST.',405)
  const token=headerKey(req)
  if(!keyPattern.test(token||''))return denied()
  const data=await body(req)
  if(!data)return fail('Send a JSON object of up to 16 KB.')
  return await report(db,{token},data)
 }catch{return fail('Could not save this update. Retry with the same runId.',503)}
}
