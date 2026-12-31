// Same code in the browser and on the user's device. Only the local helper
// can pass an explicitly enabled personal key. No shared credentials.
;(()=>{
 const clean=(s,n)=>String(s??'').replace(/[\u0000-\u0008\u000b-\u001f]/g,' ').trim().slice(0,n)
 function parse(result){
  const links=[],texts=[]
  function collect(url,title,snippet){
   try{
    const u=new URL(url)
    if(!['https:','http:'].includes(u.protocol)||u.username||u.password||u.href.length>1600||links.length>=6||links.some(x=>x.url===u.href))return
    links.push({url:u.href,title:clean(title||u.hostname,180),snippet:clean(String(snippet||'').replace(/^(?:(?:Published(?: Date)?|Author|Highlights|Text):[^\n]*?\s+(?=(?:Author|Highlights|Text):)|(?:Highlights|Text):\s*)+/i,'').replace(/\s+/g,' '),1400)})
   }catch{}
  }
  function scan(block){
   if(!block)return
   if(Array.isArray(block))return block.slice(0,12).forEach(scan)
   if(typeof block==='object'){
    if(block.results)scan(block.results)
    if(block.url)collect(block.url,block.title,block.highlights?.join?.(' ')||block.text||block.summary||block.description)
    else if(typeof block.text==='string')scan(block.text)
    return
   }
   const raw=String(block).trim()
   if(raw.startsWith('{')||raw.startsWith('['))try{const obj=JSON.parse(raw);if(typeof obj==='object')return scan(obj)}catch{}
   texts.push(raw)
   for(const part of raw.split(/\n(?=(?:Title:|\d+\. \[))/i)){
    const url=part.match(/(?:^|\n)\s*(?:URL|Link):\s*(https?:\/\/\S+)/i)?.[1]||part.match(/\]\((https?:\/\/[^)\s]+)/)?.[1]||part.match(/https?:\/\/[^\s<>"\]]+/)?.[0]
    if(url)collect(url.replace(/[),.;]+$/,''),part.split('\n')[0].replace(/^(?:Title:|#+|\d+\.)\s*/i,'').replace(/\]\(.+$/,'').replace(/^\[/,''),part.split('\n').slice(1).filter(l=>!/^URL:/.test(l)).join(' '))
   }
  }
  scan(result.structuredContent);scan(result.content)
  const raw=clean(texts.join('\n\n'),12000)
  if(result.isError){
   if(/ipv[46]|prox(y|ied)|anonymous|unauthenticated|without an? (?:api )?key|login required|api[ _-]?key|sign in/i.test(raw))throw Error('Exa requires a direct IPv4 connection for free search. Use the local office on your own network or connect your Exa account there.')
   if(/quota|limit|429|exceeded/i.test(raw))throw Error('Exa free limit reached. Wait for it to reset or connect your own Exa account on your computer.')
   if(!raw||/secret|bearer|api[ _-]?key|token|https?:|@[a-z.]+|[a-z0-9]{24}/i.test(raw))throw Error('Exa declined the request. Check your connection.')
   throw Error('Exa response · '+raw.slice(0,220))
  }
  if((!links.length&&/rate limit|[Aa]uthentication required|[Uu]nauthorized|error (?:calling|searching)|api key required/i.test(raw)))throw Error('Exa could not run this search. Check your connection or free quota.')
  return {links,text:links.length?links.map((v,i)=>(i+1)+'. '+v.title+'\n'+v.url+'\n'+v.snippet).join('\n\n'):raw}
 }
 async function search(query,{signal,key,send=fetch}={}){
  const res=await send('https://mcp.exa.ai/mcp',{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',
   headers:{Accept:'application/json, text/event-stream','Content-Type':'application/json',...(key?{'x-api-key':key}:{})},
   signal:signal||AbortSignal.timeout(35000),body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'web_search_exa',arguments:{query:query.trim().slice(0,1000),numResults:5}}})})
  if(!res.ok)throw Error(res.status===429?'Exa limit reached. Try later.':res.status===401||res.status===403?'Exa needs a direct IPv4 connection or your own account.':'Exa is unavailable ('+res.status+').')
  const reader=res.body.getReader(),decoder=new TextDecoder()
  let input='',bytes=0
  try{
   for(;;){
    const part=await reader.read()
    if(part.done)break
    bytes+=part.value.byteLength
    if(bytes>1500000)throw Error('Exa response too large.')
    input+=decoder.decode(part.value,{stream:true})
    if(input.includes('data:')&&/\r?\n\r?\n/.test(input)&&/^\s*data:\s*\{.*"(result|error)".*\}\r?$/m.test(input))break
   }
  }finally{reader.cancel().catch(()=>{})}
  input+=decoder.decode()
  const lines=input.trim().startsWith('{')?[input]:input.split(/\r?\n/).filter(l=>l.startsWith('data:')).map(l=>l.slice(5).trim())
  for(const line of lines){
   let r
   try{r=JSON.parse(line)}catch{continue}
   if(r?.error)throw Error('Exa declined the search. Check account access or free limits.')
   if(r?.result)return parse(r.result)
  }
  throw Error('No readable response from Exa.')
 }
 globalThis.nightSearch={search,parse}
})()
