import {automations} from './automations.mjs'
import {research} from './research.mjs'
import {erase,shortStore,tidy} from './retention.mjs'

// Best-effort burst protection per running worker, not a hosting billing cap.
// Reads and deletion remain available when writes are being throttled.
const bursts=new Map()
export function busy(request,path,now=Date.now()){
 if(request.method!=='POST'||path==='/api/privacy')return false
 const lane=path==='/api/account'||path==='/api/automations'?'setup':'reports'
 const max=lane==='setup'?30:180
 const entry=bursts.get(lane)
 if(!entry||now-entry.start>=10000){
  bursts.set(lane,{start:now,n:1})
  return false
 }
 return ++entry.n>max
}
export async function service(request,env,ctx){
 const path=new URL(request.url).pathname
 if(!['/desk','/mcp','/api/account','/api/automations','/hooks','/api/exa-status','/api/exa-watch','/api/privacy'].includes(path))
  return new Response('Not found',{status:404})
 const fail=(error,status=503)=>Response.json({error},{status,headers:{'Cache-Control':'no-store','Retry-After':'60'}})
 if(!env.DB)return fail('Live storage is unavailable. Try again later.')
 if(busy(request,path))return fail('The studio is busy. Retry in one minute.',429)
 try{
  if(ctx?.waitUntil)ctx.waitUntil(tidy(env.DB,env.BUCKET))
  if(path==='/api/automations'||path==='/hooks')return await automations(request,env.DB)
  const store=shortStore(env.DB,env.BUCKET)
  if(path==='/api/privacy')return await erase(request,env.DB,store)
  return await research(request,store,env.DB,()=>tidy(env.DB,env.BUCKET,true))
 }catch{return fail('Live storage is unavailable. Please try later.')}
}
