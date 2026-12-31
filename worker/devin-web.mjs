// A fixed, stateless Devin v3 adapter. No shared credentials, prompt logs or queued work.
const out=(status,body)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})
const fail=(code,message)=>out(code,{error:message})
const id=/^[a-zA-Z0-9][a-zA-Z0-9_-]{2,100}$/
export async function devinWeb(req,send=fetch){
 const origin=new URL(req.url).origin
 if(req.method!=='POST'||req.headers.get('origin')!==origin||req.headers.get('x-studio')!=='devin-task'||req.headers.get('content-type')!=='application/json')return fail(403,'Open this office in its own tab.')
 const size=Number(req.headers.get('content-length'))
 if(!size||size>96000)return fail(413,'Shorten your task.')
 let b
 try{b=await req.json()}catch{return fail(400,'Invalid request.')}
 if(!b||!['check','start','status'].includes(b.action)||typeof b.org!=='string'||!id.test(b.org)||typeof b.key!=='string'||!/^cog_[A-Za-z0-9_.-]{12,480}$/.test(b.key))return fail(400,'Check the organization ID and Devin service key.')
 const start=b.action==='start',status=b.action==='status'
 if(start&&(typeof b.prompt!=='string'||!b.prompt.trim()||b.prompt.length>25600||b.approved!==true))return fail(400,'Confirm this task in the office.')
 if(status&&(typeof b.session!=='string'||!id.test(b.session)))return fail(400,'Invalid session.')
 const endpoint='https://api.devin.ai/v3/organizations/'+b.org+'/sessions'+(status?'/'+b.session:start?'':'?limit=1')
 try{
  const r=await send(endpoint,{method:start?'POST':'GET',redirect:'error',headers:{Authorization:'Bearer '+b.key,'Content-Type':'application/json'},body:start?JSON.stringify({prompt:b.prompt}):undefined,signal:AbortSignal.timeout(24000)})
  if(!r.ok){
   if([401,403,404].includes(r.status))return fail(403,'Devin could not verify access. Check the organization, key and session permissions.')
   if([402,429].includes(r.status))return fail(429,'Devin limit reached. Review your plan in Devin.')
   return fail(502,'Devin could not confirm the request. Check Devin before retrying.')
  }
  if(!status&&!start){await r.body?.cancel();return out(200,{ok:true})}
  const data=await r.json()
  if(!id.test(data.session_id||'')||status&&data.session_id!==b.session)return fail(502,'Check the session in Devin before retrying.')
  return out(200,{session:data.session_id,status:/^[a-zA-Z_ -]{2,40}$/.test(data.status||'')?data.status:'pending'})
 }catch{return fail(502,'Lost contact with Devin. Check your sessions before retrying.')}
}
