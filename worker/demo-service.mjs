// The public studio serves recorded scenes. Only retention and legacy data
// deletion are available to the host. A guest never needs to use either.
import {service} from './service.mjs'
export async function demoService(request,env,ctx){
 const u=new URL(request.url)
 if(u.pathname==='/api/privacy'||(u.pathname==='/api/account'&&request.method==='GET'&&!u.search))return service(request,env,ctx)
 if(u.pathname==='/mcp'&&request.method==='POST'){
  if(Number(request.headers.get('content-length'))>16384)return new Response(null,{status:413})
  const op=await request.clone().json().catch(()=>null)
  if(op?.method==='tools/call'&&op.params?.name!=='clean_expired_records')return new Response(null,{status:404})
  const r=await service(request,env,ctx)
  if(op?.method!=='tools/list'||!r.ok)return r
  const data=await r.json()
  if(data?.result?.tools)data.result.tools=data.result.tools.filter(t=>t.name==='clean_expired_records')
  return Response.json(data,{headers:{'Cache-Control':'no-store'}})
 }
 return new Response('Not found',{status:404})
}
