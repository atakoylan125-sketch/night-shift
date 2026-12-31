import studio from './studio.html?raw'
import {service} from './service.mjs'

export default {
  async fetch(request: Request, env: Cloudflare.Env, ctx: ExecutionContext) {
    const path=new URL(request.url).pathname
    if(path==='/'||path==='/index.html')return new Response(studio,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}})
    if(path==='/privacy')return Response.redirect(new URL('/privacy.html',request.url).href,302)
    return service(request,env,ctx)
  }
}
