;(()=>{
 if(local)return
 const button=$('#account'),site=location.origin
 const plugins='https://chatgpt.com/plugins'
 const pluginRoute='In Plugins, choose + and Add custom MCP server'
 // Codex web tasks start in ChatGPT. The public /codex landing page offers a download.
 const providers=[
  ['Codex',plugins,pluginRoute,'https://chatgpt.com/','Open ChatGPT for Codex','Start a new chat and select Work in, then Cloud. You can use the browser without installing the app.','Cloud tasks'],
  ['Claude Code','https://claude.ai/customize/connectors','In Customize, choose Connectors, then Add custom connector','https://claude.ai/code','Open Claude Code','Sign in to Claude Code on the web. Enable the connectors in your session before sending a live task.','Coding sessions'],
  ['Devin','https://app.devin.ai/customize?tab=mcps','In Customize, choose MCPs, Myself, then Add custom MCP and HTTP','https://app.devin.ai/login','Open Devin','Sign in to Devin and start a private session. Choose your own workspace and personal connectors.','Engineering tasks'],
  ['ChatGPT',plugins,pluginRoute,'https://chatgpt.com/','Open ChatGPT','Use your own ChatGPT account. Start a regular chat or choose a GPT from your sidebar.','Everyday chats']
 ]
 const settingsNames=['ChatGPT plugins','Claude connectors','Devin MCPs','ChatGPT plugins']
 const exaURL='https://mcp.exa.ai/mcp?login'
 const seats=window.seatPicker
 let currentUser,checkTimer,loading,active=0
 const codes=new Map()
 const tabKey='night-shift-tab-v1'
 let tab=''
 try{tab=sessionStorage.getItem(tabKey)||''}catch{}
 function headers(){
  return !currentUser?.signedIn&&tab?{'X-Studio-Tab':tab}:{}
 }
 function enableTab(){
  if(currentUser?.signedIn||tab)return
  tab=Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('')
  try{sessionStorage.setItem(tabKey,tab)}catch{}
 }
 const available=()=>!!currentUser?.signedIn||names.some(name=>!!pairFor(name))
 const provider=name=>providers.find(p=>p[0]===name)
 function routeLink(a,name){
  const p=provider(name)
  if(!a||!p)return
  a.href=p[3];a.textContent=p[4]
 }
 function boardState(name){
  routeLink($('#agentLink'),name)
  const p=pairFor(name)
  if($('#connection'))$('#connection').textContent=p?.seen?'Desk reached · Reports from '+name+' appear here.':p?'Waiting for '+name+' to check in.':'Copy a task and paste it in '+name+'. For Exa activity in the room, use Live setup.'
  if($('#launchHint'))$('#launchHint').textContent=provider(name)[5]
  if($('#submit'))$('#submit').textContent=p?.seen?'Copy live task':'Copy task'
  if($('#watchWeb'))$('#watchWeb').hidden=!p&&!currentUser?.signedIn
 }
 const pairFor=name=>currentUser?.pairs?.find(p=>p.name===name&&p.until>Date.now())
 const currentTab=()=>$('#linkDesk')
 const timeAt=t=>new Date(t).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})
 function paint(){
  button.querySelector('span').textContent='Connections'
  button.classList.toggle('signed',!!currentUser?.signedIn)
  if($('#connectWeb'))boardState(chosen)
  if($('#exploreGuest')&&currentUser?.signedIn)$('#exploreGuest').textContent='Enter office'
 }
 async function readUser(){
  if(loading)return loading
  loading=(async()=>{
   const res=await fetch('/api/account',{headers:headers(),cache:'no-store',signal:AbortSignal.timeout(7500)})
   if(!res.ok)throw Error('Account unavailable.')
   const data=await res.json()
   if(currentUser&&data.scope!==currentUser.scope){codes.clear();location.reload();return}
   if(!currentUser){
    if(data.signedIn){
     loadBriefs('desk-'+data.scope)
     if($('#jobs')){$('#rules').value=storeData.rules;choose(chosen)}
    }
   }
   currentUser=data
   paint()
   if(currentTab()&&dlg.open)pairState()
   return data
  })().finally(()=>{loading=null})
  return loading
 }
 async function change(action,name){
  if(action==='issue')enableTab()
  const res=await fetch('/api/account?action='+action+'&desk='+encodeURIComponent(name),{method:'POST',headers:{...headers(),'X-Studio':'account'},signal:AbortSignal.timeout(10000)})
  const data=await res.json()
  if(!res.ok)throw Error(data.error||'Reopen the desk and try again.')
  if(data.code)codes.set(name,data)
  else codes.delete(name)
  if(loading)await loading
  await readUser()
  if(action==='issue'&&names[active]===name)window.watchOffice?.(name)
  if(action==='revoke')window.stopOfficeWatch?.(name)
  return data
 }
 async function copy(txt,out,success){
  try{await navigator.clipboard.writeText(txt);out.textContent=success}
  catch{
   out.textContent='Copy the selected text manually.'
   const area=add(out,'textarea',txt)
   area.readOnly=true;area.value=txt;area.setAttribute('aria-label','Text to copy');area.select()
  }
 }
 function task(name,code,brief){
  const instruction='Use Night Shift report_exa_search with code '+code+' for this '+name+' desk. Keep this write-only shift code private. Never send it to Exa or include it in replies. '
  if(!brief)return instruction+'Call report_exa_search with phase check only. Confirm the desk name. Do not run a search. For future Exa searches in this chat, send start with a short English question just before web_search_exa, then end with a short English answer and sources [{title,url}] using public HTTPS links, or error on failure.'
  return instruction+'If Night Shift and Exa are available, call report_exa_search with phase start and a short English question immediately before using Exa web_search_exa once. On success send phase end with a short English answer and sources [{title,url}] using public HTTPS links. On failure send error. If tools are missing, explain which ones. Never simulate a search.\n\n'+brief
 }
 function pairState(){
  if(!currentTab())return
  const name=names[active],p=pairFor(name),state=$('#pairState')
  if(p&&!p.seen&&!state.textContent)$('#liveSteps').open=true
  state.textContent=p?(p.seen?'Desk reached':'Waiting for agent')+' · Until '+timeAt(p.until):'Not paired'
  state.classList.toggle('paired',!!p?.seen)
  $('#unlink').hidden=!p
  $('#watchPair').hidden=!p
  $('#makePair').textContent=p?(codes.get(name)?.until===p.until?'Copy check again':'Replace shift code'):'Copy pairing message'
 }
 function desk(i,exaFirst=false){
  active=i;chosen=names[i]
  window.showSeat?.(chosen)
  dlg.scrollTop=0
  const [name,settings,route,,,hint]=providers[i]
  $('#deskTabs').markSeat(name)
  $('#linkDesk').innerHTML=`
   <small class="introHint">${hint}</small>
   <button class="wide" id="linkedJobs">Connect an automation →</button>
   <div class="providerActions"><a id="goChat" target="_blank" rel="noopener noreferrer"></a><button id="goDesk">View desk</button></div>
   <small>Opening a chat won’t sync it. Research reports expire in 8 hours. <a class="dataLink" href="privacy.html">Privacy &amp; data</a></small>
   <div class="shiftLine pairLine"><span>Live reports</span><strong role="status" id="pairState"></strong><button id="unlink">Disconnect</button></div>
   <button id="watchPair" class="wide">Watch desk</button>
   <details id="liveSteps" ${exaFirst?'open':''}><summary>Set up live research with Exa</summary>
   <small>Requires custom MCP tools on your account. If these settings are missing, use View desk to work manually.</small>
   <section class="setupStep"><h3>1. Add Night Shift to ${name}</h3>
   <a id="providerLink" target="_blank" rel="noopener noreferrer">Open ${settingsNames[i]}</a>
   <small>${route}. Use the Night Shift URL and select no authentication.${settings===plugins?' Create and install the plugin.':''}</small>
   <div class="copyLine"><strong>Night Shift</strong><button class="showServer" aria-expanded="false" aria-controls="deskUrl" id="showDesk">Show URL</button><button id="copyDesk" aria-label="Copy Night Shift URL">Copy URL</button></div>
   <code class="fullServer" id="deskUrl" hidden></code></section>
   <section class="setupStep" id="exaStep"><h3>2. Connect Exa</h3><small>Skip if connected. Otherwise, add Exa in the same settings using the URL below. Sign in to Exa when prompted.</small>
   <div class="copyLine"><strong>Exa</strong><button class="showServer" aria-expanded="false" aria-controls="exaUrl" id="showExa">Show URL</button><button id="copyExa" aria-label="Copy Exa URL">Copy URL</button></div>
   <code class="fullServer" id="exaUrl" hidden>${exaURL}</code></section>
   <section class="setupStep"><h3>3. Pair this desk</h3>
   <small>Enable Night Shift in a private ${name} chat and send the message below. The check runs no search. Keep the code private. It allows reports for 8 hours.</small>
   <button id="makePair" class="wide primary"></button>
   <small>Wait for “Desk reached” before starting a live task. Only reported activity appears here. Your own usage limits apply.</small></section>
   <div class="serverTest"><button id="testServer">Check Night Shift</button><small id="serverStatus" role="status">Test the server without an account or search.</small></div>
   <small>Your latest report expires after 8 hours or when replaced.</small></details>
   ${!currentUser?.signedIn&&settings===plugins?'<details><summary>Already have the Night Shift plugin?</summary><small>For the built-in plugin only. Signing in switches away from your temporary desk.</small><a target="_top" href="/signin-with-chatgpt?return_to=%2F%3Fconnect%3D'+name.toLowerCase()+'">Sign in with ChatGPT</a></details>':''}`
  $('#providerLink').href=settings;routeLink($('#goChat'),name);$('#deskUrl').textContent=site+'/desk'
  if(exaFirst){$('#liveSteps').open=true;$('#exaStep').scrollIntoView?.({block:'center'})}
  const out=$('#pairFeedback');out.textContent=''
  for(const [toggle,url] of [[$('#showDesk'),$('#deskUrl')],[$('#showExa'),$('#exaUrl')]]){
   toggle.onclick=()=>{
    url.hidden=!url.hidden
    toggle.textContent=url.hidden?'Show URL':'Hide URL'
    toggle.setAttribute('aria-expanded',String(!url.hidden))
   }
  }
  $('#testServer').onclick=async e=>{
   const b=e.currentTarget,output=$('#serverStatus')
   b.disabled=true;output.textContent='Checking server…'
   try{
    const status=await fetch('/desk',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json, text/event-stream'},
     body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/list'}),credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(8000)})
    const data=await status.json()
    if(!status.ok||data.id!==1||!data.result?.tools?.some(t=>t.name==='report_exa_search'&&t.inputSchema?.required?.includes('code')))throw Error()
    output.textContent='Server ready. Agent and Exa access still need a live check.'
   }catch{output.textContent='Server check failed. Check your connection and retry.'}
   finally{b.disabled=false}
  }
  $('#copyDesk').onclick=()=>copy(site+'/desk',out,'Night Shift URL copied.')
  $('#copyExa').onclick=()=>copy($('#exaUrl').textContent,out,'Exa URL copied.')
  $('#linkedJobs').onclick=()=>window.nightRuns.open(name)
  $('#goDesk').onclick=()=>{board(name);dlg.scrollTop=0}
  $('#watchPair').onclick=()=>{focusDesk(name);window.watchOffice?.(name)}
  $('#makePair').onclick=async e=>{
   const b=e.currentTarget;b.disabled=true
   try{
    let slot=codes.get(name),p=pairFor(name)
    if(!p||slot?.until!==p.until){
     if(p&&!confirm('Replace the current code and stop the previous chat from reporting?'))return
     slot=await change('issue',name)
    }
    if(i===active&&b.isConnected&&dlg.open)await copy(task(name,slot.code),out,'Copied. Paste into a private '+name+' chat, send, then return here.')
   }catch(err){out.textContent=err.message}
   finally{b.disabled=false;pairState()}
  }
  $('#unlink').onclick=async e=>{
   e.currentTarget.disabled=true
   try{await change('revoke',name);if(i===active)out.textContent='Shift code revoked.'}
   catch(err){out.textContent=err.message}
   finally{if(currentTab()){$('#unlink').disabled=false;pairState()}}
  }
  pairState()
 }
 function welcome(exaFirst=false){
  clearInterval(checkTimer)
  panel('Night Shift','brand',`<section id="welcome">
    <h3>${exaFirst?'Which agent will use Exa?':'Who’s joining you tonight?'}</h3>
    <p>${exaFirst?'Choose an agent to see where to add Exa as a research tool.':'Choose an agent to open your own account or set up live research.'}</p>
    <div id="pickAgent"></div>
    ${exaFirst?'<button class="wide" id="backWelcome">Back to all options</button>':'<button class="wide" id="pickExa"><img alt="" width="24" height="24" src="exa-mark.webp"><span>Set up Exa</span><small>Research for your agent</small></button>'}
    <button class="wide" id="pickAutomation">Automations <small>Connect a workflow ↗</small></button>
    <button class="wide" id="exploreGuest">Explore as a guest</button>
    <small id="privacy">Only reports sent to this office appear here. <a class="dataLink" href="privacy.html">Privacy &amp; data</a></small>
   </section>`)
  dlg.scrollTop=0
  for(const [i,name] of seats.labels.entries()){
   const subtitle=i===0?'Tasks & chats':providers[i][6]
   const pick=add($('#pickAgent'),'button','')
   pick.setAttribute('aria-label',(exaFirst?'Set up Exa with ':'Choose ')+name)
   pick.setAttribute('data-agent',name)
   pick.innerHTML='<canvas aria-hidden="true"></canvas><span>'+name+'<small>'+subtitle+'</small></span>'
   const face=pick.querySelector('canvas')
   if(face){
    icon(face,'agents')
    const ctx=face.getContext('2d')
    ctx.fillStyle=['#77f3c3','#ffae7d','#dab1ff','#a2ceff'][i]
    for(const [x,y,w,h] of [[7,0,2,2],[4,7,2,2],[10,7,2,2],[6,12,4,1]])ctx.fillRect(x,y,w,h)
    if(i===1){ctx.fillRect(2,2,2,3);ctx.fillRect(12,2,2,3)}
    if(i===2){ctx.fillRect(6,7,4,1);ctx.fillRect(0,7,2,2);ctx.fillRect(14,7,2,2)}
   }
   pick.onclick=()=>open(i===0?seats.current():name,exaFirst)
  }
  if(exaFirst)$('#backWelcome').onclick=()=>welcome()
  else $('#pickExa').onclick=()=>welcome(true)
  $('#pickAutomation').onclick=()=>window.nightRuns.open(chosen)
  $('#exploreGuest').onclick=()=>dlg.close()
  paint()
 }
 async function open(name,exaFirst=false){
  if(!provider(name))return welcome()
  clearInterval(checkTimer)
  panel('Connect your agent','agents','<div id="accountBody"><small>Checking your session…</small></div>')
  dlg.scrollTop=0
  const body=$('#accountBody')
  try{
   const data=await readUser()
   if(!body.isConnected||!dlg.open)return
   body.innerHTML=`<div class="shiftLine"><button id="changeAgent">All options</button>${data.signedIn?'<span><b></b> Private office</span><a href="/signout-with-chatgpt?return_to=%2F" target="_top">Sign out</a>':'<span>Keep this tab open</span>'}</div>
    <div class="row" id="deskTabs"></div><div class="seatModes" role="group" aria-label="Choose how to use this desk" id="seatModes" hidden></div><div id="linkDesk"></div><small role="status" id="pairFeedback"></small>`
   $('#changeAgent').onclick=()=>welcome()
   seats.mount($('#deskTabs'),$('#seatModes'),name,n=>desk(names.indexOf(n),exaFirst))
   desk(names.indexOf(name),exaFirst)
   checkTimer=setInterval(async()=>{
    if(!body.isConnected||!dlg.open)return clearInterval(checkTimer)
    if(document.hidden||!pairFor(names[active])||pairFor(names[active]).seen)return pairState()
    try{await readUser();pairState()}catch{if(currentTab())$('#pairState').textContent='Could not check desk'}
   },8000)
  }catch{
   body.textContent='Live setup is temporarily unavailable. '
   const link=add(body,'a','');link.target='_blank';link.rel='noopener noreferrer';routeLink(link,name)
   add(body,'button','Try again').onclick=()=>open(name,exaFirst)
   add(body,'button','View desk').onclick=()=>board(name)
   add(body,'button','All options').onclick=()=>welcome()
  }
 }
 window.officeAccount={
  open,provider,welcome,
  paint,boardState,headers,available,
  signed:()=>!!currentUser?.signedIn,
  hasPair:name=>!!pairFor(name),
  checked:name=>!!pairFor(name)?.seen,
  ready:()=>readUser(),
  async copyBrief(j){
   const item=codes.get(j.agent),p=pairFor(j.agent),out=$('#feedback')
   if(!p?.seen)return copy([j.rules,j.prompt].filter(Boolean).join('\n\n'),out,'Copied. Open '+j.agent+', paste and send. This task will not report live.')
   const brief=[j.rules,j.prompt].filter(Boolean).join('\n\n')
   const msg=item?.until===p.until?task(j.agent,item.code,brief):'Use the Night Shift shift code already paired in this chat. If unavailable ask me to pair again. Report start, then use Exa web_search_exa once, then report end with the answer and sources, or error on failure.\n\n'+brief
   await copy(msg,out,'Copied. Paste into your paired '+j.agent+' chat and send to start.')
  }
 }
 button.onclick=()=>welcome()
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)readUser().catch(()=>{})})
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
 const query=new URLSearchParams(location.search)
 const connect=(query.get('connect')||'').toLowerCase()
 const target=names.find(n=>[n.toLowerCase(),n.split(' ')[0].toLowerCase()].includes(connect))
 if(query.has('tools')||query.has('automations'))return
 if(target)open(target)
 else if(query.has('gpt')||connect==='gpt')open('ChatGPT')
 else if(connect==='exa')welcome(true)
 else if(!['replay','notes','live'].some(k=>query.has(k))||query.has('connect'))welcome()
 else readUser().catch(()=>{})
})()
window.addEventListener('storage',e=>{if(e.key==='night-erased'&&e.newValue)location.reload()})
