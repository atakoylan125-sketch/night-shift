// Legacy codes are write-only. New pairs may collect one addressed question at a time. No access to
// other jobs, browser sessions, agent accounts, search keys or billing.
// Keep existing offsets stable for issued grants. ChatGPT has its own credentials.
export const desks=['Codex','Claude Code','Devin','ChatGPT']
const shift=8*60*60*1000
const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}})
export const sameOrigin=r=>r.headers.get('origin')===new URL(r.url).origin
const digest=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),v=>v.toString(16).padStart(2,'0')).join('')
export const scope=user=>digest('studio-v1:'+user)
const get=async(b,k)=>{const f=await b.get(k);return f?await f.json():null}
const deskKey=(folder,i)=>folder+'pair-'+i+'.json'
const ref=id=>'grants/'+id+'.json'
export async function account(r,b,user,folder,temporary=false){
 if(!user&&!temporary)return json({signedIn:false},r.method==='GET'?200:401)
 if(!b)return json({error:'Studio storage is unavailable.'},503)
 const url=new URL(r.url)
 if(r.method==='GET'){
  const pairs=await Promise.all(desks.map(async(name,i)=>{
   const p=await get(b,deskKey(folder,i))
   return p?.until>Date.now()?{name,until:p.until,seen:p.seen||0,inbox:!!p.inbox,issued:p.issued}:null
  }))
  return json(temporary?{signedIn:false,temporary:true,pairs:pairs.filter(Boolean)}:
   {signedIn:true,scope:await scope(user),pairs:pairs.filter(Boolean)})
 }
 if(r.method!=='POST'||!sameOrigin(r)||r.headers.get('X-Studio')!=='account')return json({error:'Reopen your desk and try again.'},403)
 if(r.headers.has('X-Office-Scope')&&r.headers.get('X-Office-Scope')!==(user?await scope(user):'guest'))return json({error:'Your office changed.'},409)
 if(!['issue','revoke'].includes(url.searchParams.get('action')))return json({error:'Unknown action.'},400)
 const i=desks.indexOf(url.searchParams.get('desk'))
 if(i<0)return json({error:'Unknown desk.'},400)
 const key=deskKey(folder,i),file=await b.get(key),prev=await file?.json()
 const onlyIf=file?{etagMatches:file.etag}:{etagDoesNotMatch:'*'}
 if(url.searchParams.get('action')==='revoke'){
  if(!prev?.id)return json({revoked:true})
  if(!await b.put(key,'{}',{onlyIf}))return json({error:'Desk changed. Reload and try again.'},409)
  if(prev?.id)await b.delete(ref(prev.id))
  await b.delete(folder+'question-'+i+'.json')
  return json({revoked:true})
 }
 if(prev?.issued>Date.now()-3000)return json({error:'Wait a few seconds and try again.'},429)
 const code=crypto.randomUUID().replaceAll('-',''),id=await digest(code)
 const inbox=url.searchParams.get('receive')==='1'
 if(inbox&&r.headers.get('X-Office-Scope')!==(user?await scope(user):'guest'))return json({error:'Your office changed.'},409)
 const issued=Date.now(),until=issued+(inbox&&url.searchParams.get('remember')==='1'?30*86400000:shift)
 if(!await b.put(key,JSON.stringify({id,issued,until,inbox}),{onlyIf}))return json({error:'Desk changed. Reload and try again.'},409)
 await b.put(ref(id),JSON.stringify({folder,i,until,inbox}))
 if(prev?.id)await b.delete(ref(prev.id))
 return json({code,until})
}
export async function resolve(b,code){
 if(typeof code!=='string'||!/^[a-f0-9]{32}$/.test(code))return null
 const id=await digest(code),grant=await get(b,ref(id))
 if(!grant)return null
 const {folder,i}=grant,key=deskKey(folder,i)
 const f=await b.get(key),pair=await f?.json()
 if(!pair||pair.id!==id||!(pair.until>Date.now()))return null
 const markSeen=async()=>pair.seen||await b.put(key,JSON.stringify({...pair,seen:Date.now()}),{onlyIf:{etagMatches:f.etag}})
 return {folder,desk:desks[i],id,markSeen,inbox:!!pair.inbox&&!!grant.inbox}
}
