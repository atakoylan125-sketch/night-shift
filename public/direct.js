// Loaded by the loopback companion only. Seat, provider and name are separate.
;(()=>{
 if(!local)return
 const docs={'Codex':'https://developers.openai.com/codex/cli/','Claude Code':'https://code.claude.com/docs/en/quickstart','Devin':'https://docs.devin.ai/work-with-devin/devin-cli'}
 const labels={ready:'Connected',login:'Sign in required',missing:'App not installed',unknown:'Connection unverified',metered:'Metered credentials · account sign-in required',checking:'Checking…',offline:'Office disconnected'}
 const prefs='night-profiles-v1',drafts={},states={},login=new Set()
 let hasKey=false,view=0,current=null,checkId=0,onlyDraft=''
 function clean(raw,max){return typeof raw==='string'?raw.trim().slice(0,max):''}
 function valid(id,data){
  const d=defaults[id]
  return {name:clean(data?.name,20)||d.name,provider:names.includes(data?.provider)?data.provider:id,
   role:clean(data?.role,80)||d.role,instructions:clean(data?.instructions,2000),
   color:/^#[0-9a-f]{6}$/i.test(data?.color)?data.color:d.color,research:data?.research===true}
 }
 function save(){
  try{localStorage.setItem(prefs,JSON.stringify(profiles))}catch{say('Settings are available for this tab only.',ata,5)}
 }
 try{
  const data=JSON.parse(localStorage.getItem(prefs))
  for(const id of names){profiles[id]=valid(id,data?.[id]);paintPerson(id)}
 }catch{}
 const button=(el,title,fn,cls='wide')=>{
  const b=add(el,'button',title);b.type='button';b.className=cls;b.onclick=fn;return b
 }
 const link=(el,title,url,cls='')=>{
  const a=add(el,'a',title);a.href=url;a.className=cls;a.target='_blank';a.rel='noopener noreferrer';return a
 }
 const box=(title,id='',job=null)=>{
  view++;current=null
  panel(title,'agents','<div class="office" id="desktop"></div>')
  dlg.scrollTop=0
  const root=$('#desktop')
  if(id){
   const edit=button(root,'✎',()=>settings(id,()=>job?result(job):task(id)),'edit')
   edit.setAttribute('aria-label','Edit '+displayName(id))
   add(root,'div',providerTitle(job?.provider||profiles[id].provider),'eyebrow')
  }
  return root
 }
 async function raw(path,body,phase,auth='session',signal){
  try{
   const r=await fetch('/desk-api/'+path,{method:'POST',credentials:'same-origin',redirect:'error',cache:'no-store',
    signal:signal||AbortSignal.timeout(path==='login'?250000:16000),
    headers:{'Content-Type':'application/json','X-Night-Access':auth,Accept:phase?'application/x-ndjson':'application/json'},body:JSON.stringify(body)})
   let data
   if(r.headers.get('content-type')?.includes('application/x-ndjson')){
    const reader=r.body.pipeThrough(new TextDecoderStream()).getReader()
    let buf=''
    for(;;){
     const part=await reader.read()
     if(part.done)break
     buf+=part.value
     const lines=buf.split('\n');buf=lines.pop()
     for(const line of lines){
      if(!line)continue
      const event=JSON.parse(line)
      if(event.phase){if(event.id===body.id)phase(event.phase)}
      else data=event
     }
    }
   }else data=await r.json()
   if(!data)throw Error()
   if(!r.ok||data.error)throw Object.assign(Error(data.error||'This request was rejected.'),{known:true})
   return data
  }catch(e){
   if(e.known)throw e
   throw Error('Office connection lost. Keep Terminal open and use its private link. Check the provider before trying again.')
  }
 }
 const access=new URLSearchParams(location.hash.slice(1)).get('local')
 if(location.hash)history.replaceState(null,'',location.pathname)
 const unlocked=access?raw('unlock',{},null,access).then(()=>true,()=>false):Promise.resolve(true)
 async function request(...args){await unlocked;return raw(...args)}
 function helper(el,msg){const line=add(el,'small',msg);line.setAttribute('role','status');return line}
 function tools(el){
  const d=add(el,'details','')
  add(d,'summary','Personal Exa key · optional')
  const info=helper(d,'Free search has usage limits. Your optional key stays in helper memory until you remove it or quit. Each paid search requires your choice.')
  const keyField=add(d,'input','')
  keyField.type='password';keyField.autocomplete='off';keyField.placeholder='Exa API key';keyField.setAttribute('aria-label','Personal Exa key')
  const act=button(d,'',async()=>{
   act.disabled=true
   try{const r=await request('exa-key',{value:hasKey?'':keyField.value.trim()});hasKey=r.personalExa;info.textContent=hasKey?'Key saved until you quit.':'Key removed.'}
   catch(e){info.textContent=e.message}
   finally{keyField.value='';act.disabled=false;draw()}
  })
  function draw(){keyField.hidden=hasKey;act.textContent=hasKey?'Remove Key':'Save for This Session'}
  draw()
  request('preferences',{}).then(r=>{hasKey=r.personalExa;draw()}).catch(e=>{info.textContent=e.message})
 }
 function preferences(){
  const el=box('Office Settings')
  for(const id of names){
   const row=button(el,displayName(id),()=>settings(id,preferences),'flowLink wide')
   add(row,'small',providerTitle(profiles[id].provider))
  }
  tools(el)
  link(el,'Privacy & data','./privacy.html')
  button(el,'New Task',()=>task(chosen,true),'primary wide')
 }
 function settings(id,back){
  const p=profiles[id],el=box('Agent Settings'),row=add(el,'div','','inline')
  function field(parent,title,value,tag,limit){
   const label=add(parent,'label',title),field=add(label,tag,'')
   if(limit)field.maxLength=limit
   field.value=value
   return field
  }
  const name=field(row,'Name',p.name,'input',20)
  const color=field(row,'Color',p.color,'input');color.type='color';color.value=p.color
  const role=field(el,'Role',p.role,'input',80)
  const instructions=field(el,'Instructions',p.instructions,'textarea',2000)
  instructions.rows=3
  const provider=field(el,'Provider','','select')
  for(const key of names)add(provider,'option',providerTitle(key)).value=key
  provider.value=p.provider
  provider.disabled=!!activeJob(id)
  const state=helper(el,'')
  let seq=0,reset=false
  async function refresh(){
   const n=++seq,agent=provider.value
   state.textContent='Connection · Checking…'
   try{const r=await request('status',{agent,seat:id})
    if(n===seq){states[agent]=r.state;state.textContent='Connection · '+labels[r.state]}}
   catch(e){if(n===seq)state.textContent=e.message}
  }
  provider.onchange=refresh;refresh()
  helper(el,'Role and instructions go only to the provider you choose. Never put credentials here.')
  button(el,'Save Changes',()=>{
   if(!name.value.trim()){name.focus();return}
   profiles[id]=valid(id,{...p,research:reset?false:p.research,name:name.value,color:color.value,role:role.value,instructions:instructions.value,provider:activeJob(id)?p.provider:provider.value})
   paintPerson(id);save();statusUI()
   if(notice?.agent===id)notice.by=displayName(id)
   if(p.provider!==profiles[id].provider)task(id)
   else back()
  },'wide primary')
  const actions=add(el,'div','','actions')
  button(actions,'Reset to Defaults',()=>{
   reset=true;const d=defaults[id];name.value=d.name;color.value=d.color;instructions.value='';role.value=d.role
   if(!provider.disabled)provider.value=d.provider
   refresh()
  },'')
  button(actions,'Back',back,'')
 }
 function task(id,general=false,only=false){
  chosen=id
  const p=profiles[id],agent=p.provider,el=box(only?'Exa Only':p.name,only?'':id)
  const ticket=view
  if(general){
   const tabs=add(el,'div','','deskTabs')
   for(const key of names){
    const b=button(tabs,displayName(key),()=>task(key,true),'')
    b.setAttribute('aria-pressed',String(id===key));add(b,'small',providerTitle(profiles[key].provider))
   }
  }
  const status=helper(el,''),label=add(el,'label',only?'What should Exa find?':'What should '+p.name+' do?')
  const area=add(label,'textarea','')
  area.rows=4;area.maxLength=only?1000:5000
  area.placeholder=only?'Search for sources…':'Write a three-shot opening for a short film set in Kadıköy.'
  area.value=only?onlyDraft:drafts[id]||''
  area.oninput=()=>{if(only)onlyDraft=area.value;else drafts[id]=area.value;draw()}
  function check(label,checked){
   const l=add(el,'label','')
   const c=add(l,'input','');c.type='checkbox';c.checked=checked;l.append(label)
   return c
  }
  const research=check('Search with Exa first',p.research);research.parentNode.hidden=only
  research.onchange=()=>{p.research=research.checked;save();personal.checked=false;draw()}
  const personal=check('Use my Exa key for this search · may cost credits',false)
  const note=helper(el,''),main=add(el,'div',''),err=helper(el,'')
  err.className='error'
  const actions=add(el,'div','','actions')
  button(actions,only?'Back to Task':'Exa Only',()=>task(id,false,!only),'')
  button(actions,only?'Office Settings':'Agent Settings',()=>only?preferences():settings(id,()=>task(id,general)),'')
  const last=jobs.find(j=>j.agent===id)
  if(last&&!last.active)button(el,'View Result',()=>result(last),'wide subtle')
  let state='checking'
  function draw(){
   const search=only||p.research
   personal.parentNode.hidden=!(hasKey&&search)
   status.textContent=only?'Independent search · No agent required':labels[state]
   note.textContent=(search?'Exa will receive your question. ':'')+(only?'':agent+' will receive the task'+(search?' and sources':'')+'. Your plan limits and fees apply.')
   main.replaceChildren()
   const active=activeJob(id)
   if(active){button(main,'View Progress',()=>result(active),'primary wide');return}
   if((only&&state!=='offline')||state==='ready'){
    const send=button(main,only?'Search with Exa':'Start Task',()=>{
     const q=area.value.trim()
     if(q&&(!search||q.length<=1000))start(id,q,only,search,search&&hasKey&&personal.checked)
    },'wide primary')
    const long=search&&area.value.trim().length>1000
    send.disabled=long||!area.value.trim()
    err.textContent=long?'Exa accepts up to 1,000 characters. Shorten the question or turn search off.':''
    return
   }
   if(state==='checking'||login.has(agent)){
    button(main,login.has(agent)?'Complete sign-in in the official app…':'Checking…',()=>{},'wide primary').disabled=true
    return
   }
   if(state==='missing')link(main,'Install '+agent,docs[agent],'cta primary')
   if(state==='login'||state==='metered')button(main,'Connect '+agent,async()=>{
    login.add(agent);draw()
    let message=''
    try{await request('login',{agent,seat:id})}catch(e){message=e.message}
    finally{login.delete(agent);current?.refresh();if(ticket===view&&message)err.textContent=message}
   },'wide primary')
   button(main,'Check Again',refresh)
  }
  async function refresh(){
   const token=++checkId
   if(!only){state='checking';draw()}
   try{
    const r=await request(only?'preferences':'status',only?{}:{agent,seat:id})
    if(token!==checkId||ticket!==view||!dlg.open)return
    hasKey=r.personalExa
    if(!only)states[agent]=state=r.state
    if(state!=='login')err.textContent=''
   }catch(e){if(ticket!==view||token!==checkId)return;state='offline';err.textContent=e.message}
   draw()
   if((only||state==='ready')&&document.activeElement===$('#close'))area.focus()
  }
  current={refresh,agent,only}
  draw();refresh()
 }
 window.addEventListener('focus',()=>{if(current&&dlg.open&&!current.only&&!login.has(current.agent))current.refresh()})
 let visible=null
 function result(j){
  if(!j)return
  const who=j.only?'Exa':displayName(j.agent)
  const el=box(who+' · '+(j.active?'Progress':j.error?j.phase:'Result'),j.only?'':j.agent,j)
  visible={job:j,view}
  if(!j.only){
   const connection=helper(el,labels[states[j.provider]]||'Checking connection…')
   if(!j.active&&!j.error)request('status',{agent:j.provider,seat:j.agent}).then(r=>{connection.textContent=labels[r.state]}).catch(()=>{connection.textContent=labels.offline})
  }
  if(jobs.length>1){
   const tabs=add(el,'div','','deskTabs')
   for(const item of jobs){
    const tab=button(tabs,displayName(item.agent),()=>result(item),'')
    tab.setAttribute('aria-pressed',String(j===item));add(tab,'small',item.phase)
   }
  }
  add(el,'p',j.question)
  const line=helper(el,j.phase);line.className='taskState'
  if(j.answer){
   add(el,'p',j.answer,'answer')
   button(el,'Copy Answer',async e=>{
    const copy=e.currentTarget
    try{await navigator.clipboard.writeText(j.answer);copy.textContent='Copied'}
    catch{line.textContent='Select the answer to copy it.'}
   })
  }
  for(const entry of j.links){
   try{
    const url=new URL(entry.url)
    if(['https:','http:'].includes(url.protocol)&&!url.username&&!url.password)
     link(el,entry.title||url.hostname,url.href,'source')
   }catch{}
  }
  if(j.error)helper(el,j.error).className='error'
  if(j.active){
   button(el,'Watch Desk',()=>focusDesk(j.agent),'primary wide')
   const b=button(el,'Stop',()=>stop(j))
   b.disabled=!!j.stopping
  }else{
   if(j.searchError&&j.provider===profiles[j.agent].provider){
    button(el,'Retry Search',()=>start(j.agent,j.question,j.only,true,j.personal),'primary wide')
    if(j.personal)helper(el,'Retry asks for confirmation before using your key again.')
    if(!j.only)button(el,'Continue Without Exa',()=>start(j.agent,j.question,false,false,false))
   }
   if(j.error)button(el,'Edit Task',()=>task(j.agent,false,j.only))
   button(el,'New Task',()=>{
    if(j.only)onlyDraft=''
    else drafts[j.agent]=''
    task(j.agent,false,j.only)
   },j.error?'wide subtle':'wide primary')
  }
 }
 function update(j,phase){
  j.phase=phase;statusUI()
  if(dlg.open&&visible?.job===j&&visible.view===view)result(j)
 }
 function finish(j,phase,error){
  j.error=error;j.active=false
  if(error&&!j.only)states[j.provider]=/lost|disconnected/i.test(error)?'offline':'unknown'
  if(error)exaRack.signal({tool:'exa',phase:'cancel',run:j.id})
  else if(j.only){if(onlyDraft.trim()===j.question)onlyDraft=''}
  else if(drafts[j.agent]?.trim()===j.question)drafts[j.agent]=''
  notice={agent:j.agent,by:j.only?'Exa':displayName(j.agent),text:error||'Ready. Open my desk to read the result.',at:Date.now()}
  jobs=[j,...jobs.filter(other=>other!==j)]
  update(j,phase)
  if(current&&chosen===j.agent&&dlg.open)current.refresh()
 }
 async function stop(j){
  if(j.stopping||!j.active)return
  j.stopping=true;update(j,'Stopping…')
  let ok=false
  try{ok=(await request('stop',{id:j.id,seat:j.agent,agent:j.provider})).confirmed}catch{}
  j.ctrl.abort()
  finish(j,ok?'Stopped':'Stop unconfirmed',ok?'Stopped on this computer. Any remote work may still count toward usage.':'Could not confirm the stop. Check your provider before retrying.')
 }
 async function start(id,question,only,search,personal){
  if(activeJob(id))return result(activeJob(id))
  const {provider,role,instructions}=profiles[id]
  if(personal&&!confirm('Use your own Exa key for this search? Your Exa account may be charged.'))return
  const j={id:crypto.randomUUID(),agent:id,provider,question,only,personal,active:true,links:[],ctrl:new AbortController()}
  const base={id:j.id,agent:provider,seat:id,question}
  jobs=[j,...jobs.filter(other=>other.agent!==id)]
  notice=null;focusDesk(id);update(j,'Starting…')
  let sources='',searching=search
  const fire=(phase,detail={})=>exaRack.signal({tool:'exa',requester:id,run:j.id,phase,query:question,...detail})
  function phase(event){
   if(j.stopping||!j.active)return
   if(event==='search'){update(j,'Searching with Exa…');fire('start')}
   else if(event==='work')update(j,'Working…')
  }
  try{
   if(search){
    const r=await request('search',{...base,personal},phase,'session',AbortSignal.any([j.ctrl.signal,AbortSignal.timeout(44000)]))
    if(j.stopping)return
    j.links=r.links||[];sources=(r.text||'').slice(0,14000)
    const first=j.links.find(l=>l.url?.startsWith('https://'))
    fire('end',{finding:first?{...first,verified:true,answer:first.snippet||first.title}:undefined})
    if(only)j.answer=sources||j.links.map(l=>l.title).join('\n')
    searching=false
   }
   if(!only){
    update(j,'Starting…')
    const r=await request('run',{...base,sources,role,instructions},phase,'session',AbortSignal.any([j.ctrl.signal,AbortSignal.timeout(270000)]))
    if(j.stopping)return
    j.answer=r.answer
   }
   if(!j.answer)throw Error('No answer returned.')
   finish(j,'Complete')
  }catch(e){
   if(j.stopping)return
   j.searchError=searching
   finish(j,searching?'Search failed':'Task failed',e.message)
  }
 }
 window.visitDesk=id=>{
  const j=jobs.find(job=>job.agent===id)
  focusDesk(id)
  if(j)result(j)
  else task(id)
 }
 window.openResult=()=>result(jobs.find(j=>j.active)||jobs[0])
 window.visitExa=()=>task(chosen,false,true)
 window.meetTeam=()=>task(chosen,true)
 $('#btn-agents').lastChild.nodeValue='Tasks'
 $('#newTask').onclick=window.meetTeam
 $('#account').onclick=preferences
 window.addEventListener('storage',e=>{if(e.key==='night-erased')location.reload()})
})()
