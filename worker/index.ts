import studio from './studio.html?raw'
import {research} from './research.mjs'
export default {
  async fetch(request: Request, env: Cloudflare.Env) {
    const path=new URL(request.url).pathname
    if(path==='/mcp'||path==='/desk'||path==='/api/account'||path==='/api/exa-watch'||path==='/api/exa-status')return research(request,env.BUCKET)
    if(path==='/'||path==='/index.html')return new Response(studio,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}})
    return new Response('Not found',{status:404})
  }
}
