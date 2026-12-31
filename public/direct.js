// On-demand tasks. No polling or background launches for unconnected visitors.
;(()=>{
 const here='http://127.0.0.1:48764',web='https://night-shift.atakoylan.chatgpt.site'
 const cloud=window.webAgents
 const tokenName=local?'night-local':'night-companion'
 const get=k=>{try{return localStorage.getItem(k)||''}catch{return ''}}
 const save=(k,v)=>{try{if(v)localStorage.setItem(k,v);else localStorage.removeItem(k)}catch{}}
 const desks=['Codex','Claude Code','Devin']
 const labels=['GPT / Codex','Claude Code','Devin']
 const docs=['https://developers.openai.com/codex/cli/','https://code.claude.com/docs/en/quickstart','https://docs.devin.ai/work-with-devin/devin-cli']
 const commands=['codex login','claude auth login','devin auth login']
 const desk=n=>firstSeat(n)?'Codex':desks.includes(n)?n:'Codex'
 const label=n=>labels[desks.indexOf(desk(n))]
 const button=(parent,title,fn,cls='')=>{const b=add(parent,'button',title);b.type='button';b.className=cls;b.onclick=fn;return b}
 const link=(parent,title,url)=>{const a=add(parent,'a',title);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a}
 const query=new URLSearchParams(location.search)
 let auth=(local||query.has('desktop'))?get(tokenName):'',info=null,problem='',draft='',research=true,personal=false,connecting=false
 let currentUser=null,loading=null
 const hash=new URLSearchParams(location.hash.slice(1))
 const claim=hash.get('link'),start=hash.get('local')
 if(claim||start)history.replaceState({},'',location.pathname+location.search)
 if(local&&start&&/^[0-9a-f]{64}$/.test(start)){auth=start;save(tokenName,start)}
 if(desks.includes(get('night-agent')))chosen=get('night-agent')
 const viaWeb=n=>n==='Devin'&&!!cloud?.connected(n)
 const ready=n=>viaWeb(n)||info?.agents?.[desk(n)]==='ready'
 const paired=n=>window.webChat?.paired(n)?n:firstSeat(n)&&window.webChat?.paired(n==='Codex'?'ChatGPT':'Codex')?(n==='Codex'?'ChatGPT':'Codex'):null
 window.deskReady=n=>!!(ready(n)||paired(n)||(firstSeat(n)&&chatStatus()==='ready'))
 const connected=()=>desks.filter(n=>ready(n)||paired(n))
 const displayErr=e=>e.name==='TimeoutError'?'The request timed out. Check the provider before retrying.':e.name==='TypeError'?'Cannot reach the local office. Start Night Shift on your computer and allow local network access.':e.message
 async function request(path,body={},signal,timeout=18000){
  if(!local&&location.origin!==web)throw Error('Use the original web office or your local copy.')
  if(!auth&&path!=='claim')throw Error('Open the private link in your Night Shift terminal.')
  const abort=AbortSignal.timeout(timeout)
  const res=await fetch(here+'/desk-api/'+path,{method:'POST',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'same-origin',
   headers:{'Content-Type':'application/json','X-Night-Access':auth},body:JSON.stringify(body),signal:signal?AbortSignal.any([signal,abort]):abort})
  const out=await res.json()
  if(!res.ok)throw Error(out.error||'The local office declined this request.')
  return out
 }
 function header(){
  const btn=$('#account'),n=connected().length
  btn.classList.toggle('signed',!!n)
  btn.querySelector('span').textContent=n?n+' connected':connecting?'Checking…':'Connect'
  btn.title=n?connected().map(label).join(', '):'Connect your agents'
  const main=$('#newTask'),name='New task'
  main.title=name;main.setAttribute('aria-label',name);main.querySelector('span').textContent=name
 }
 window.refreshDesks=()=>{header();statusUI();window.repaintTask?.()}
 async function check(){
  if(loading)return loading
  loading=(async()=>{
   connecting=true;problem='';header()
   try{
    if(auth)info=await request('status')
    else info=null
   }catch(e){info=null;problem=displayErr(e)}
   finally{connecting=false;header()}
  })()
  try{await loading}finally{loading=null}
 }
 function feedback(s){const out=$('#directFeedback');if(out)out.textContent=s}
 function drawConnections(back){
  if(!local&&cloud&&!info)return window.showConnections({desk:chosen,draft,problem,back,onTask:openTask})
  panel('Your agents','agents','<div id="directSetup"><div id="setupBody"></div><small role="status" id="directFeedback"></small><div id="setupBottom"></div></div>')
  const box=$('#setupBody'),bottom=$('#setupBottom')
  if(!info){
   if(local){
    add(box,'p',problem||'Open the private address shown in the Night Shift terminal on this computer.')
    button(box,'Check again',()=>connections(back),'primary wide')
   }else{
    add(box,'p','This browser could not load connections. Refresh the office to try again.')
    button(box,'Search with Exa',()=>openTask(chosen,true),'wide')
   }
  }else{
   const hint=add(box,'small',local?'Connected to this computer. Sign in through each official app.':'Linked to this computer. Leave Night Shift running to send tasks.')
   hint.className='directHint'
   desks.forEach((agent,i)=>{
    const state=info.agents[agent],row=add(box,'div','');row.className='providerLine'
    const left=add(row,'div','');add(left,'strong',labels[i])
    const caption={ready:i===0?'Using Codex CLI':'Signed in',missing:'App not installed',login:'Sign in required',unknown:'Could not verify account',metered:'API billing detected. Use a plan login.'}
    add(left,'small',caption[state]||'Unavailable')
    if(ready(agent))button(row,'Use',()=>openTask(agent),'ready')
    else if(state==='missing')link(row,'Install',docs[i])
    else if(local&&state==='login')button(row,'Sign in',async e=>{
     const b=e.currentTarget;b.disabled=true
     feedback('Finish '+labels[i]+' sign-in in your browser or the Night Shift terminal.')
     try{await request('login',{agent},null,250000);await connections(back)}
     catch(err){b.disabled=false;feedback(displayErr(err)+' You can also run '+commands[i]+' in Terminal.')}
    })
    else if(local)link(row,'Help',docs[i])
    else add(row,'small','Use local office')
   })
   const ex=add(box,'div','');ex.className='providerLine';const el=add(ex,'div','');add(el,'strong','Exa');add(el,'small','Free search · daily limit');button(ex,'Search',()=>openTask(chosen,true))
   if(local&&!info.personalExa){
    const details=add(box,'details','')
    add(details,'summary','Use a personal Exa key')
    add(details,'small','Optional. The key stays in memory until the helper closes. You choose whether to use it on each search. Your plan may charge credits.')
    const field=add(details,'input','')
    field.type='password';field.autocomplete='off';field.placeholder='Exa API key';field.setAttribute('aria-label','Exa API key');field.className='wide'
    button(details,'Save for this session',async()=>{
     const value=field.value.trim();field.value=''
     try{await request('exa-key',{value});await connections(back)}catch(e){feedback(displayErr(e))}
    },'wide')
   }else if(local&&info.personalExa)button(box,'Forget personal Exa key',async()=>{
    try{await request('exa-key',{value:''});await connections(back)}catch(e){feedback(displayErr(e))}
   },'wide')
   button(box,'Refresh accounts',()=>connections(back),'wide')
   if(local)button(box,info.linked?'Link another browser':'Link web office',async()=>{
    if(!confirm('Allow the Night Shift website in this browser to send tasks to this computer for 30 days? Any previous web link will stop working. Tasks use your provider plans. You can disconnect anytime.'))return
    try{const out=await request('link');location.assign(web+'/#link='+out.code)}
    catch(e){feedback(displayErr(e))}
   },'wide')
   if(info.linked)button(box,'Unlink web office',async()=>{
    try{await request('unlink');if(!local){auth='';save(tokenName,'')}await connections(back)}
    catch(e){feedback(displayErr(e))}
   },'wide')
   add(box,'small','Your own provider limits apply. Check extra usage settings before starting a task.')
  }
  if(back)button(bottom,'Back to task',()=>openTask(chosen,back==='search'),'wide')
  link(bottom,'Privacy & data','./privacy.html')
 }
 async function connections(back=false){
  if(!local&&cloud&&!info){problem='';return drawConnections(back)}
  panel('Your agents','agents','<p id="agentWait" role="status">Checking your computer…</p>')
  const n=$('#agentWait')
  await check()
  if(n.isConnected&&dlg.open)drawConnections(back)
 }
 function openTask(name,only=false){
  chosen=desk(name)
  showSeat(chosen)
  panel(only?'Search with Exa':'New task','agents',
   '<div id="directTask"><div id="deskPick"></div><label id="taskTitle" for="brief"></label><textarea id="brief" maxlength="5000" rows="4"></textarea>'+
   '<label id="researchLine" class="checkLine"><input type="checkbox" id="research"><img src="./exa-mark.webp" width="18" height="18" alt="">Search with Exa first</label>'+
   '<label id="personalLine" class="checkLine" hidden><input type="checkbox" id="personal">Use my Exa key for this search · may cost credits</label>'+
   '<small id="directHint"></small><button id="submit" class="wide primary"></button><small id="directFeedback" role="status"></small><div class="directFoot" id="directFoot"></div></div>')
  const area=$('#brief'),pick=$('#deskPick'),submit=$('#submit'),hint=$('#directHint'),footer=$('#directFoot')
  area.value=draft;area.oninput=()=>{draft=area.value;feedback('')}
  area.placeholder=only?'What would you like to find?':'Ask for a treatment, a comparison, or a research brief…'
  $('#taskTitle').textContent=only?'Search the web':'What should your agent do?'
  $('#researchLine').hidden=only
  $('#research').checked=research
  $('#research').onchange=e=>{research=e.target.checked;paint()}
  $('#personal').onchange=e=>{personal=e.target.checked}
  personal=false
  const tabs=desks.map((a,i)=>button(pick,labels[i],()=>{chosen=a;showSeat(a);save('night-agent',a);feedback('');paint()}))
  pick.hidden=only
  function paint(){
   tabs.forEach((b,i)=>{b.setAttribute('aria-pressed',String(desks[i]===chosen));b.classList.toggle('sel',desks[i]===chosen)})
   const running=!!activeJob(chosen)
   const browser=viaWeb(chosen)
   $('#personalLine').hidden=!((cloud?.personal()||local&&info?.personalExa)&&(research||only))
   submit.disabled=!only&&connecting
   submit.textContent=running?'View active task':only?'Search with Exa':connecting?'Checking…':ready(chosen)?'Start task':paired(chosen)?'Use paired chat':'Connect '+label(chosen)
   hint.textContent=running?'This desk has a task in progress.':only?'Search for sources without running a model.':browser?
    'Starts a real Devin cloud session on your organization’s plan.'+
     (research?' Your question goes to Exa first.':''):ready(chosen)?'This uses your connected app and its plan.':paired(chosen)?'Your paired chat can pick up a research question.':chosen==='Devin'?'Pair your chat or connect your Devin account.':'Pair your own chat for research. It may ask you to confirm each question.'
  }
  window.repaintTask=()=>{if(area.isConnected&&$('#brief')===area)paint()}
  button(footer,only?'Use an agent':'Exa only',()=>openTask(chosen,!only))
  if(jobs.length||window.studioFindings?.length)button(footer,'Results',()=>openResult())

  button(footer,'Connections',()=>connections(only?'search':'task'))
  submit.onclick=()=>{
   if(activeJob(chosen))return openResult(chosen)
   if(!only&&!ready(chosen)&&paired(chosen))return window.webChat.show(paired(chosen),area.value)
   if(!only&&!ready(chosen)&&!local&&!info&&chosen!=='Devin'&&window.webChat)return window.webChat.show(firstSeat(chosen)?'ChatGPT':chosen,area.value)
   if(!only&&!ready(chosen))return connections('task')
   const question=area.value.trim()
   if(!question){feedback('Write a question first.');area.focus();return}
   if((research||only)&&question.length>1000){feedback('Exa accepts up to 1,000 characters here. Shorten the search or turn Exa off.');return}
   const browser=viaWeb(chosen)
   if(!only&&browser&&chosen==='Devin'&&!confirm('Start a Devin cloud session? It may access connected resources and use your organization’s credits. '+(research?'Search excerpts will go to Devin. ':'')+'Closing this tab does not stop Devin.'))return
   if(!only&&!browser&&!get('night-usage-'+chosen)){
    if(!confirm('Use '+label(chosen)+' on this computer? Tasks count toward your provider limits. Extra usage may cost money if you enabled it. No tasks will run without a click.'))return
    save('night-usage-'+chosen,'ok')
   }
   submit.disabled=true
   run(chosen,question,only,only||research,personal&&!!(cloud?.personal()||local&&info?.personalExa))
  }
  area.onkeydown=e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'&&!e.isComposing){e.preventDefault();submit.click()}}
  paint()
  if(loading)loading.finally(()=>{if(area.isConnected)paint()})
  if(innerWidth>650)area.focus()
 }
 function showJob(j){
  if(j.error)feedback(j.error)
  const area=$('#answer')
  area.textContent=j.answer||j.error&&'No answer received.'||j.phase
  const links=$('#sourceList');links.replaceChildren()
  if(j.session)link(links,'Open session in Devin ↗',j.session).className='source'
  if(j.only&&j.links?.length){
   area.textContent=j.links.length+' sources'
   links.classList.add('searchResults')
  }
  for(const s of j.links||[]){
   try{const u=new URL(s.url);if(!['https:','http:'].includes(u.protocol)||u.username||u.password)continue
    const a=link(links,s.title||s.name||u.hostname,s.url);a.className='source'
    if(j.only){
     add(a,'small',u.hostname.replace(/^www\./,''))
     if(s.snippet)add(links,'p',s.snippet.slice(0,320)+(s.snippet.length>320?'…':''))
    }
   }catch{}
  }
  const tools=$('#resultActions');tools.replaceChildren()
  if(j.status==='running'&&!j.control){
   button(tools,'Watch desk',()=>focusDesk(j.agent),'primary')
  }else if(j.active){
   button(tools,'Watch desk',()=>focusDesk(j.agent),'primary')
   button(tools,j.session?'Stop watching':'Stop',()=>j.control.abort())
  }else{
   if(j.answer&&!j.session)button(tools,'Copy answer',async()=>{try{await navigator.clipboard.writeText(j.answer);feedback('Copied.')}catch{feedback('Select the answer and copy it manually.')}})
   button(tools,j.error?'Edit task':'New task',()=>{if(j.error)draft=j.prompt;openTask(j.agent,j.error&&j.only)},'primary')
   if(j.error)button(tools,'Connect',()=>connections('task'))
  }
 }
 function openResult(name,id){
  const all=[...jobs,...(window.studioFindings||[]).map(s=>({...s,label:s.agent,answer:s.result,phase:s.status}))]
  const j=all.find(j=>j.id===id)||all.find(j=>j.agent===name)||all.find(j=>j.active)||all[0]
  if(!j)return openTask(chosen)
  panel(j.label+' · '+j.phase,'agents','<div id="directResult"><div id="resultPick"></div><p id="asked"></p><div id="answer"></div><div id="sourceList"></div><small id="directFeedback" role="status"></small><div class="row" id="resultActions"></div></div>')
  $('#directResult').dataset.id=j.id
  $('#asked').textContent=j.prompt
  if(all.length>1)for(const item of all)button($('#resultPick'),item.label+' · '+item.prompt.slice(0,20),()=>openResult(null,item.id),item===j?'sel':'')
  showJob(j)
 }
 function update(j,phase){
  j.phase=phase
  statusUI()
  if(dlg.open&&$('#directResult')?.dataset.id===j.id)openResult(null,j.id)
 }
 const fire=(j,phase,extra={})=>document.dispatchEvent(new CustomEvent('gece:tool',{detail:{tool:'exa',phase,query:j.prompt,run:j.id,requester:j.agent,...extra}}))
 async function run(agent,question,only,useExa,usePersonal){
  const webTask=viaWeb(agent),key=usePersonal&&cloud?.exa()
  if(activeJob(agent))return
  const j={agent,id:crypto.randomUUID(),control:new AbortController(),label:only?'Exa':label(agent),active:true,prompt:question,only,links:[]}
  const sig=j.control.signal
  jobs=[j,...jobs.filter(x=>x.active||x.agent!==agent)].slice(0,6)
  draft='';notice=null;focusDesk(agent)
  let stage='start',sources=''
  try{
   if(useExa){
    stage='search';update(j,'Searching');fire(j,'start')
    const result=info&&!webTask&&!key?await request('search',{agent,question,id:j.id,personal:!!usePersonal},sig,42000):
     await nightSearch.search(question,{key:key||undefined,signal:AbortSignal.any([sig,AbortSignal.timeout(35000)])})
    sig.throwIfAborted()
    j.links=result.links||[];sources=result.text||''
    const first=j.links.find(x=>x.url.startsWith('https:'))
    fire(j,'end',{empty:!j.links.length&&!sources,finding:first?{...first,verified:true,answer:first.snippet||first.title}:undefined})
    stage='found'
    if(!sources)throw Error('Exa returned no results. Try a more specific question.')
   }
   if(only)j.answer=sources
   else{
    stage='agent';update(j,'Working')
    const out=webTask?await cloud.run(agent,question,sources,{signal:sig,approved:agent==='Devin',progress:({url,phase})=>{
     j.session=url;update(j,phase)
    }}):await request('run',{agent,question,id:j.id,sources},sig,265000)
    sig.throwIfAborted();j.answer=out.answer
   }
   if(!j.answer)throw Error('No answer returned.')
   j.active=false
   jobs=[j,...jobs.filter(x=>x!==j)]
   notice=only?null:{agent,text:j.answer.slice(0,135),by:j.label,at:Date.now()}
   update(j,'View result')
  }catch(e){
   if(stage==='search')fire(j,sig.aborted?'cancel':'error')
   j.error=sig.aborted?(j.session?'Stopped watching. Stop the session in Devin to avoid further usage.':'Stopped waiting. Previous requests may count toward your limits.'):e.name==='TypeError'&&!local?(stage==='search'?'Could not reach Exa. Check your network or try without web search.':'Could not reach the provider. Check your account before retrying.'):displayErr(e)
   j.active=false;j.answer=sources
   jobs=[j,...jobs.filter(x=>x!==j)]
   if(stage==='search'&&!sig.aborted)fire(j,'cancel')
   notice={agent,text:j.error,by:j.label,at:Date.now()}
   update(j,sig.aborted?'Stopped':stage==='search'?'Search failed':'Task failed')
  }
 }
 window.refreshReports=()=>{const id=$('#directResult')?.dataset.id;if(dlg.open&&id&&window.studioFindings?.some(s=>s.id===id))openResult(null,id)}
 window.openTask=openTask;window.openResult=openResult
 $('#newTask').onclick=()=>openTask(chosen)
 $('#account').onclick=()=>connections()
 window.officeAccount={
  available:()=>!!currentUser?.signedIn,signed:()=>!!currentUser?.signedIn,headers:()=>({}),hasPair:()=>false,checked:()=>false,
  async ready(){
   if(local)return {signedIn:false}
   const r=await fetch('./api/account',{headers:window.webChat?.headers(),cache:'no-store',signal:AbortSignal.timeout(6500)})
   if(!r.ok)throw Error('Account unavailable.')
   currentUser=await r.json();return currentUser
  }
 }
 window.addEventListener('storage',e=>{if(e.key==='night-erased'||e.key===tokenName)location.reload()})
 async function init(){
  header()
  if(!local&&cloud)await cloud.init()
  if(claim&&!local&&/^[a-f0-9]{64}$/.test(claim)){
   try{const data=await request('claim',{code:claim});auth=data.access;save(tokenName,auth)}
   catch(e){problem=displayErr(e);drawConnections(false);return}
  }
  if(auth)await check()
  if(connected().length&&!ready(chosen)&&!paired(chosen))chosen=connected()[0]
  if(dlg.open)return
  if(query.has('connect')||query.has('setup')||local&&start&&!connected().length||claim&&!connected().length)return drawConnections(false)
  if(query.has('exa'))openTask(chosen,true)
  else if(query.has('task')||claim||local&&start)openTask(chosen)
  if(!local&&!auth&&location.origin===web&&query.has('live')){
   try{if((await window.officeAccount.ready()).signedIn)window.resumeReports?.()}catch{}
  }
 }
 init()
})()
