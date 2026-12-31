;(()=>{
 if(local)return
 const button=$('#account'),site=location.origin
 const providers=[
  ['Codex','https://chatgpt.com/plugins','Plugins → + → Add custom MCP server','https://chatgpt.com/'],
  ['Claude Code','https://claude.ai/settings/connectors','Settings → Connectors → Add custom connector','https://claude.ai/code'],
  ['Devin','https://app.devin.ai/','Settings → MCP Marketplace → Add a remote server','https://app.devin.ai/']
 ]
 let currentUser,checkTimer,loading,active=0
 const codes=new Map()
 const pairFor=name=>currentUser?.pairs?.find(p=>p.name===name&&p.until>Date.now())
 const currentTab=()=>$('#linkDesk')
 const timeAt=t=>new Date(t).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})
 function paint(){
  button.querySelector('span').textContent=currentUser?.signedIn?'My office':'Sign in'
  button.classList.toggle('signed',!!currentUser?.signedIn)
  if($('#connectWeb'))$('#connectWeb').textContent=currentUser?.signedIn?'Connections':'Sign in'
 }
 async function readUser(){
  if(loading)return loading
  loading=(async()=>{
   const res=await fetch('/api/account',{cache:'no-store',signal:AbortSignal.timeout(7500)})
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
   return data
  })().finally(()=>{loading=null})
  return loading
 }
 async function change(action,name){
  const res=await fetch('/api/account?action='+action+'&desk='+encodeURIComponent(name),{method:'POST',headers:{'X-Studio':'account'},signal:AbortSignal.timeout(10000)})
  const data=await res.json()
  if(!res.ok)throw Error(data.error||'Sign in again to continue.')
  if(data.code)codes.set(name,data)
  else codes.delete(name)
  await readUser()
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
  state.textContent=p?(p.seen?'Desk reached':'Waiting for agent')+' · Until '+timeAt(p.until):'No active shift'
  state.classList.toggle('paired',!!p?.seen)
  $('#unlink').hidden=!p
  $('#makePair').textContent=p?(codes.get(name)?.until===p.until?'Copy check again':'Replace shift code'):'Copy pairing message'
 }
 function desk(i){
  active=i
  const [name,settings,route,chat]=providers[i]
  for(const [j,t] of Array.from($('#deskTabs').children).entries()){
   t.classList.toggle('sel',j===i);t.setAttribute('aria-pressed',String(j===i))
  }
  $('#linkDesk').innerHTML=`
   <div class="shiftLine"><strong id="pairState"></strong><button id="unlink">Disconnect</button></div>
   <section class="setupStep"><h3>1. Add Night Shift</h3>
   <a id="providerLink" target="_blank" rel="noopener noreferrer">Open ${name} settings ↗</a>
   <small>${route}. Name it Night Shift. Copy the server URL and select no sign-in. Your private pairing message authorizes one desk.</small>
   <div class="copyLine"><strong>Night Shift</strong><button class="showServer" aria-expanded="false" aria-controls="deskUrl" id="showDesk">Show URL</button><button id="copyDesk">Copy URL</button></div>
   <code class="fullServer" id="deskUrl" hidden></code></section>
   <section class="setupStep"><h3>2. Connect Exa</h3><small>Already using Exa in this agent? Skip this step. Otherwise add a second server named Exa, choose OAuth and sign in with Exa.</small>
   <div class="copyLine"><strong>Exa</strong><button class="showServer" aria-expanded="false" aria-controls="exaUrl" id="showExa">Show URL</button><button id="copyExa">Copy URL</button></div>
   <code class="fullServer" id="exaUrl" hidden>https://mcp.exa.ai/mcp?login</code></section>
   <section class="setupStep"><h3>3. Pair this desk</h3>
   <small>Paste the message in a private ${name} chat with both tools enabled. It checks the desk without running a search. Anyone with the code can post to this desk for 8 hours. It cannot read your history.</small>
   <button id="makePair" class="wide primary"></button>
   <div class="row"><a id="goChat" target="_blank" rel="noopener noreferrer">Open ${name} ↗</a><button id="goDesk">Watch desk</button></div></section>
   <small>Requires custom remote MCP tools in your plan and workspace. If a tool is missing from your session, try a supported chat or preview the room. The latest report stays on the server until replaced. Disconnecting here stops new reports. Manage Exa access in the agent’s settings.</small>`
  $('#providerLink').href=settings;$('#goChat').href=chat;$('#deskUrl').textContent=site+'/desk'
  const out=$('#pairFeedback');out.textContent=''
  for(const [toggle,url] of [[$('#showDesk'),$('#deskUrl')],[$('#showExa'),$('#exaUrl')]]){
   toggle.onclick=()=>{
    url.hidden=!url.hidden
    toggle.textContent=url.hidden?'Show URL':'Hide URL'
    toggle.setAttribute('aria-expanded',String(!url.hidden))
   }
  }
  $('#copyDesk').onclick=()=>copy(site+'/desk',out,'Night Shift URL copied.')
  $('#copyExa').onclick=()=>copy($('#exaUrl').textContent,out,'Exa URL copied.')
  $('#goDesk').onclick=()=>{focusDesk(name);window.watchOffice?.(name)}
  $('#makePair').onclick=async e=>{
   const b=e.currentTarget;b.disabled=true
   try{
    let slot=codes.get(name),p=pairFor(name)
    if(!p||slot?.until!==p.until){
     if(p&&!confirm('Replace the current code and stop the previous chat from reporting?'))return
     slot=await change('issue',name)
    }
    if(i===active&&b.isConnected)await copy(task(name,slot.code),out,'Copied. Paste into a private '+name+' chat, send, then return here.')
   }catch(err){out.textContent=err.message}
   finally{b.disabled=false;pairState()}
  }
  $('#unlink').onclick=async e=>{
   e.currentTarget.disabled=true
   try{await change('revoke',name);out.textContent='Shift code revoked.'}
   catch(err){out.textContent=err.message}
   finally{if(currentTab()){$('#unlink').disabled=false;pairState()}}
  }
  pairState()
 }
 async function open(name){
  clearInterval(checkTimer)
  panel('My office','agents','<div id="accountBody"><small>Checking your session…</small></div>')
  dlg.scrollTop=0
  const body=$('#accountBody')
  try{
   const data=await readUser()
   if(!body.isConnected||!dlg.open)return
   if(!data.signedIn){
    body.innerHTML=`<h3>Bring your own agents</h3><p>Sign in to give your chats a private place to send research. Then connect Night Shift and Exa in your agent’s web settings.</p>
     <a class="signIn" target="_top" href="/signin-with-chatgpt?return_to=%2F%3Fconnect%3D1">Sign in with ChatGPT ↗</a>
     <small>Codex, Claude Code and Devin need remote MCP support. You can explore the studio and replay saved scenes as a guest.</small>
     <button class="wide" id="guestDemo">Replay a sample</button>`
    $('#guestDemo').onclick=replayVegas
    return
   }
   body.innerHTML=`<div class="shiftLine"><span><b></b> Signed in with ChatGPT</span><a href="/signout-with-chatgpt?return_to=%2F" target="_top">Sign out</a></div>
    <div class="row" id="deskTabs"></div><div id="linkDesk"></div><small role="status" id="pairFeedback"></small>`
   providers.forEach(([n],idx)=>add($('#deskTabs'),'button',n).onclick=()=>desk(idx))
   desk(Math.max(0,names.indexOf(name)))
   checkTimer=setInterval(async()=>{
    if(!body.isConnected||!dlg.open)return clearInterval(checkTimer)
    if(document.hidden||!pairFor(names[active]))return pairState()
    try{await readUser();pairState()}catch{if(currentTab())$('#pairState').textContent='Could not check desk'}
   },4500)
  }catch{
   body.textContent='Could not check your session. '
   add(body,'button','Try again').onclick=()=>open(name)
  }
 }
 window.officeAccount={
  open,
  paint,
  signed:()=>!!currentUser?.signedIn,
  hasPair:name=>!!pairFor(name),
  ready:()=>readUser(),
  async copyBrief(j){
   const item=codes.get(j.agent),p=pairFor(j.agent),out=$('#feedback')
   if(!p)return open(j.agent)
   const brief=[j.rules,j.prompt].filter(Boolean).join('\n\n')
   const msg=item?.until===p.until?task(j.agent,item.code,brief):'Use the Night Shift shift code already paired in this chat. If unavailable ask me to pair again. Report start, then use Exa web_search_exa once, then report end with the answer and sources, or error on failure.\n\n'+brief
   await copy(msg,out,'Copied. Paste into your paired '+j.agent+' chat and send to start.')
  }
 }
 button.onclick=()=>open(chosen)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)readUser().catch(()=>{})})
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
 if(new URLSearchParams(location.search).has('connect'))open('Codex')
 else readUser().catch(()=>{})
})()
