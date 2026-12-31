// Standalone Cloudflare Workers Free entry point. No Sites identity gateway.
// Browser capabilities isolate offices. Never trust forwarded identity headers.
import {demoService} from './demo-service.mjs'
import {sweep} from './retention.mjs'

export default {
 async fetch(request,env,ctx){
  const path=new URL(request.url).pathname
  if(path==='/mcp'||path==='/signin-with-chatgpt'||path==='/signout-with-chatgpt')return new Response('Unavailable',{status:404})
  const safe=new Request(request)
  for(const name of [...safe.headers.keys()]){
   if(name.startsWith('oai-authenticated-'))safe.headers.delete(name)
  }
  return demoService(safe,{DB:env.DB},ctx)
 },
 async scheduled(_event,env){
  await sweep(env.DB)
 }
}
