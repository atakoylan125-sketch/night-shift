import studio from './studio.html?raw'
import {service} from './service.mjs'

export default {
  async fetch(request: Request, env: Cloudflare.Env, ctx: ExecutionContext) {
    const path=new URL(request.url).pathname
    if(path==='/'||path==='/index.html')return new Response(studio,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; script-src 'self'; object-src 'none'; connect-src 'self' https://mcp.exa.ai http://127.0.0.1:48764; img-src 'self' data: blob:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'self' https://chatgpt.com" ,'X-Content-Type-Options':'nosniff'}})
    if(path==='/privacy')return Response.redirect(new URL('/privacy.html',request.url).href,302)
    return service(request,env,ctx)
  }
}
