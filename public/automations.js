// One live feed for all desks. The room only animates work a sender reports.
;(()=>{
 const hub=$('#autoHub')
 if(local){hub.hidden=true;return}
 const origin=location.origin,storageKey='night-office-v1'
 const modes=['Agent · MCP','Webhook']
 const linkKeys=new Map(),seen=new Map()
 let state={links:[],runs:[]},device='',office='',timer,revision=0,first=true,offline=false
 let screen='',desk=names.includes(chosen)?chosen:names[0],mode=0,selected='',locked=false
 let running=[],speechLines=[],banner='',history=[],renderKey='',checkedAt=0
 const tabs=names.slice()
 const keyFor=r=>r.link+'~'+r.runId
 const clockAt=t=>new Date(t).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})
 const status=r=>({running:'Working',done:'Complete',failed:'Failed',stopped:'Disconnected',stale:'No recent update'})[r.status]
 const only=el=>el?.isConnected&&dlg.open
 const visible=()=>only($('#automations'))
 const readKey=()=>{try{return localStorage.getItem(storageKey)||''}catch{return ''}}
 const feedback=text=>{const out=$('#autoFeedback');if(out)out.textContent=text}
 const generate=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('')
 function exa(r,phase){
  const detail={phase,requester:r.agent,tool:'exa',query:r.task,run:'auto-'+keyFor(r),monitored:true}
  if(phase==='end'&&r.url)detail.finding={title:r.task,url:r.url,answer:r.message,verified:true}
  document.dispatchEvent(new CustomEvent('gece:tool',{detail}))
 }
 function ingest(data){
  const now=Date.now(),arrived=[]
  for(const [key,r] of seen)if(!data.runs.some(x=>keyFor(x)===key)){
   if(r.status==='running'&&r.exa)exa(r,'cancel')
   seen.delete(key)
  }
  for(const row of [...data.runs].reverse()){
   const key=keyFor(row),old=seen.get(key),active=row.status==='running'
   if(old&&old.updated===row.updated&&old.status===row.status&&old.message===row.message)continue
   seen.set(key,row)
   const recent=!first&&data.now-row.updated<40000
   if(row.exa){
    const continuing=old?.exa&&old.status==='running'
    if(!continuing&&(active||(recent&&row.started!==row.updated&&!['stale','stopped'].includes(row.status))))exa(row,'start')
    if(!active&&(continuing||(recent&&row.started!==row.updated)))exa(row,row.status==='done'?'end':row.status==='failed'?'error':'cancel')
   }
   if((recent||first&&active)&&!['stale','stopped'].includes(row.status))
    arrived.push({agent:row.agent,by:'Automation',at:now,text:(row.message||row.task+' · '+status(row)).slice(0,150)})
  }
  if(arrived.length)speechLines=arrived.slice(-3)
  if(first||JSON.stringify(state.runs)!==JSON.stringify(data.runs)){
   history=data.runs.map(r=>({id:'auto-'+keyFor(r),agent:r.agent,status:r.status,created:r.started,updated:r.updated,
    prompt:r.task,result:r.message,links:r.url?[{name:'Open result ↗',url:r.url}]:[]}))
  }
  state=data;first=false;offline=false;checkedAt=now
  running=data.runs.filter(r=>r.status==='running')
  const agents=[...new Set(running.map(r=>r.agent))]
  banner=running.length?(agents.length>=3?agents.length+' agents':agents.join(' + '))+' · '+running.length+' running':''
  hub.classList.toggle('live',!!running.length)
  if(visible())paint()
  if($('#jobs')&&dlg.open){refresh();window.officeAccount?.paint()}
  statusUI()
 }
 async function request(data,key=device){
  const headers={'X-Studio':'automations'}
  if(key)headers['X-Night-Office']=key
  if(data)headers['Content-Type']='application/json'
  let res
  try{
   res=await fetch('/api/automations',{method:data?'POST':'GET',headers,body:data?JSON.stringify(data):undefined,cache:'no-store',signal:AbortSignal.timeout(10000)})
  }catch{throw Error('Connection interrupted. Check your network and retry.')}
  const out=await res.json().catch(()=>null)
  if(!res.ok||!out)throw Error(out?.error||'Could not reach the office. Try again.')
  return out
 }
 async function poll(force=false){
  clearTimeout(timer)
  if(document.hidden&&!force)return
  const seq=++revision
  try{
   if(!office){
    const user=await window.officeAccount.ready()
    if(!user||seq!==revision)return
    office=user.signedIn?'signed':'guest'
    if(office==='guest')device=readKey()
   }
   if(!device&&office==='guest'){
    if(visible()&&screen==='loading')home()
    return
   }
   const data=await request()
   if(seq!==revision)return
   if(offline)feedback('')
   if(data.signedIn!==(office==='signed'))return location.reload()
   ingest(data)
   if(visible()&&screen==='loading')home()
  }catch(e){
   if(seq!==revision)return
   offline=true
   if(visible()){
    if(screen==='loading')home()
    feedback('Offline · '+e.message)
   }
   statusUI()
  }finally{
   if(seq===revision&&(state.links.length||visible()||offline))timer=setTimeout(()=>poll(),offline?60000:running.length?4000:visible()?10000:30000)
  }
 }
 function action(el,label,fn,cls=''){
  const b=add(el,'button',label);b.type='button';b.className=cls
  b.onclick=async()=>{
   if(locked)return
   locked=true;b.disabled=true;feedback('')
   try{await fn(b)}catch(e){feedback(e.message)}finally{locked=false;b.disabled=false}
  }
  return b
 }
 function external(el,text,url){
  const a=add(el,'a',text+' ↗');a.href=url;a.rel='noopener noreferrer';a.target='_blank';return a
 }
 async function copy(text,label){
  if(!text)throw Error('Generate a new key to copy setup again.')
  try{await navigator.clipboard.writeText(text);feedback(label+' copied.')}
  catch{
   const field=add($('#autoFeedback'),'textarea','')
   field.setAttribute('aria-label',label+' · Copy manually')
   field.readOnly=true;field.value=text;field.focus();field.select()
   add($('#autoFeedback'),'small','Clipboard blocked. Copy the selected text and keep it private.')
  }
 }
 function layout(page,html){
  screen=page;renderKey=''
  panel('Automations','agents','<div id="automations">'+html+'<small role="status" id="autoFeedback"></small></div>')
  dlg.scrollTop=0
 }
 function pick(el,labels,selectedIndex,fn){
  const buttons=labels.map((label,i)=>action(el,label,()=>{mark(i);fn(i)}))
  function mark(n){buttons.forEach((b,i)=>{b.classList.toggle('sel',n===i);b.setAttribute('aria-pressed',String(n===i))})}
  mark(selectedIndex)
 }
 function home(){
  const blank=!state.links.length
  layout('home','<div id="deskPulse"></div>'+
   '<p class="autoIntro">Keep your schedule in the tool you use. Send short reports here. History expires after 72 hours. Inactive connections expire after 90 days. <a class="dataLink" href="privacy.html">Privacy &amp; data</a></p>'+
   '<div id="autoLinks"></div><div id="newLink"></div><section id="logBook"></section><div id="deviceAccess"></div>')
  if(!office){action($('#newLink'),'Retry',()=>open(desk),'wide');return}
  if(blank)form()
  else action($('#newLink'),'+ Connect automation',()=>form(),'primary wide')
  if(office==='guest')access()
  action($('#deviceAccess'),'All options',()=>window.officeAccount.welcome(),'wide')
  paint()
 }
 function form(){
  const box=$('#newLink')
  box.innerHTML='<div class="smallTitle">Choose a desk</div><div id="deskTabs" class="row"></div><div class="seatModes" role="group" aria-label="Choose how to use this desk" id="seatModes" hidden></div>'+
   '<input id="linkName" aria-label="Automation name" placeholder="Name your automation" maxlength="60" autocomplete="off">'+
   '<small id="linkHint"></small>'
  const name=$('#linkName')
  const hint=()=>{$('#linkHint').textContent='Try “'+['Weekly film research','Review new shots','Daily build','Daily briefing'][tabs.indexOf(desk)]+'”. Use a private agent task or a webhook.'}
  const row=$('#deskTabs')
  window.seatPicker.mount(row,$('#seatModes'),desk,name=>{desk=name;row.markSeat(name);hint()})
  hint()
  async function create(){
   if(!name.value.trim()){name.focus();throw Error('Name the workflow you want to follow.')}
   if(!device&&office==='guest'){
    const key=readKey()||generate()
    try{localStorage.setItem(storageKey,key)}catch{throw Error('Allow site storage in this browser to remember your office.')}
    device=key
   }
   const label=name.value.trim(),target=desk
   const result=await request({action:'create',desk:target,label})
   if(!only(box)){await poll();return}
   linkKeys.set(result.id,result.token)
   state.links=[{id:result.id,desk:target,label},...state.links.filter(l=>l.id!==result.id)]
   setup(result.id);await poll()
  }
  const submit=action(box,'Create connection',create,'wide primary')
  name.onkeydown=e=>{if(e.key==='Enter')submit.click()}
  if(office==='guest')add(box,'small','This browser will remember your office. Only use a personal browser.')
  if(state.links.length)action(box,'Cancel',home,'wide')
 }
 function access(){
  const area=add($('#deviceAccess'),'details','')
  add(area,'summary','Browser access')
  add(area,'small','This browser holds the key to your office. Save it privately to restore your links on another browser. Anyone with this key can manage this office. Never paste it into an agent.')
  if(device){
   action(area,'Copy recovery key',()=>copy('office_'+device,'Private recovery key'),'wide')
   action(area,'Forget this browser',()=>{
    if(!confirm('Remove local access? Save the recovery key first. Existing connections will keep reporting.'))return
    localStorage.removeItem(storageKey);location.reload()
   },'wide')
  }else{
   const key=add(area,'input','');key.placeholder='Private recovery key';key.type='password';key.autocomplete='off';key.setAttribute('aria-label','Private recovery key')
   action(area,'Restore office',async()=>{
    const code=key.value.trim().replace(/^office_/,'')
    if(!/^[a-f0-9]{64}$/.test(code))throw Error('Enter the private office recovery key.')
    const check=await request(null,code)
    if(check.signedIn||!check.links.length&&!check.runs.length)throw Error('No saved office found for that key.')
    localStorage.setItem(storageKey,code);location.reload()
   },'wide')
  }
 }
 function linkState(l){
  const found=state.runs.find(r=>r.link===l.id)
  const ts=Math.max(found?.updated||0,l.checked||0)
  if(!ts)return 'Waiting for first report'
  if(found?.status==='running')return 'Working · '+clockAt(found.updated)
  return (!found||ts>found.updated?'Check received':status(found))+' · '+clockAt(ts)
 }
 function paint(){
  if(screen==='setup'){
   const l=state.links.find(l=>l.id===selected)
   if(!l){home();feedback('This link is no longer active.');return}
   $('#senderState').textContent=linkState(l)
   return
  }
  if(screen!=='home')return
  const serial=JSON.stringify([state.links,state.runs])
  if(serial===renderKey)return
  renderKey=serial
  const strip=$('#deskPulse'),list=$('#autoLinks'),log=$('#logBook')
  const expanded=new Set([...log.querySelectorAll('details[open]')].map(d=>d.dataset.key))
  strip.replaceChildren();list.replaceChildren();log.replaceChildren()
  for(const name of window.seatPicker.labels){
   const atSeat=n=>window.seatPicker.matches(name,n)
   const live=running.filter(r=>atSeat(r.agent)).length
   const card=add(strip,'div','')
   const icon=add(card,'i','');icon.classList.toggle('on',live>0)
   const linked=state.links.filter(l=>atSeat(l.desk))
   const checked=linked.some(l=>l.checked||state.runs.some(r=>r.link===l.id))
   add(card,'strong',name);add(card,'small',live?live+' working':checked?'Idle':linked.length?'Waiting':'No link')
  }
  for(const l of state.links){
   const row=action(list,'',()=>setup(l.id),'autoItem')
   const title=add(row,'span',l.label)
   add(title,'small',l.desk+' · '+linkState(l))
   add(row,'span','›')
  }
  if(state.runs.length){
   add(log,'div','Recent runs').className='smallTitle'
   for(const r of state.runs){
    const d=add(log,'details','');d.dataset.key=keyFor(r);d.open=expanded.has(d.dataset.key)
    const summary=add(d,'summary',r.agent+' · '+r.task)
    add(summary,'small',status(r)+' · '+clockAt(r.updated))
    add(d,'small',r.label+' · '+r.runId+' · Started '+clockAt(r.started))
    if(r.message)add(d,'p',r.message)
    if(r.url)external(d,'Open result',r.url)
    if(r.status==='stale')add(d,'small','No update in 24 hours. A later report can still arrive.')
    if(!state.links.some(l=>l.id===r.link))action(d,'Clear saved runs for this link',()=>clear(r.link),'wide')
   }
   add(log,'small','Up to 100 recent runs across all desks. Each link keeps the last 50 finished or inactive runs.')
  }
 }
 async function clear(id){
  if(!confirm('Remove the saved history for this link? Active runs will stay.'))return
  await request({action:'clear',id});await poll()
 }
 function setup(id){
  const link=state.links.find(l=>l.id===id)
  if(!link)return home()
  selected=id;desk=link.desk
  layout('setup','<div id="autoBack"></div><strong id="selectedLabel"></strong><small id="senderState"></small>'+
   '<div id="autoModes" class="row"></div><section id="autoGuide"></section><div class="row" id="autoDone"></div>'+
   '<details id="manageLink"><summary>Manage connection</summary></details>')
  action($('#autoBack'),'‹ All automations',home)
  $('#selectedLabel').textContent=link.desk+' · '+link.label
  pick($('#autoModes'),modes,mode,i=>{mode=i;guide(link)})
  guide(link);paint()
  action($('#autoDone'),'Watch office',()=>dlg.close())
  action($('#autoDone'),'Add another',()=>{home();form()})
  const controls=$('#manageLink')
  action(controls,'Replace private key',()=>rotate(link),'wide')
  action(controls,'Clear saved runs',()=>clear(id),'wide')
  action(controls,'Disconnect',async()=>{
   if(!confirm('Disconnect this link? New reports will be blocked. Your automation will keep running in its original app.'))return
   await request({action:'revoke',id})
   linkKeys.delete(id)
   state.links=state.links.filter(l=>l.id!==id)
   if(visible())home()
   await poll()
  },'wide danger')
 }
 async function rotate(link){
  if(!confirm('The previous key will stop working immediately. Update this automation with the new one.'))return
  const data=await request({action:'rotate',id:link.id})
  linkKeys.set(link.id,data.token)
  if(visible()&&selected===link.id)setup(link.id)
  await poll()
 }
 function guide(link){
  const box=$('#autoGuide');box.replaceChildren()
  const key=linkKeys.get(link.id),provider=window.officeAccount.provider(link.desk)
  const server=origin+'/desk',url=origin+'/hooks'
  const step=(el,n,txt)=>{const h=add(el,'div','');h.className='stepTitle';add(h,'span',n);add(h,'strong',txt)}
  const row=(el,name,text,button='Copy')=>{
   const item=add(el,'div','');item.className='copyLine'
   add(item,'strong',name);action(item,button,()=>copy(text,name))
  }
  const keyControl=el=>key?row(el,'Private key',key,'Copy key'):action(el,'Generate a replacement key',()=>rotate(link),'wide')
  if(mode===0){
   step(box,1,'Add Night Shift once')
   const a=add(box,'div','');a.className='copyLine'
   external(a,link.desk+' settings',provider[1])
   action(a,'Copy MCP URL',()=>copy(server,'MCP URL'))
   add(box,'small',(link.desk==='Codex'?'In Codex, add the URL under MCP servers. For the web plugin, use '+provider[2]:provider[2])+'. Enable Night Shift for the scheduled task. If your runner can’t use MCP, choose Webhook.')
   if(['Codex','Claude Code'].includes(link.desk)){
    const cli=add(box,'details','')
    add(cli,'summary','Using '+link.desk+' in a terminal?')
    const cmd=(link.desk==='Codex'?'codex mcp add night-shift --url ':'claude mcp add --transport http night-shift ')+server
    row(cli,'Add MCP server',cmd,'Copy command')
    add(cli,'small','Run once where your task runs. Start a new session and allow the reporting tool.')
   }
   step(box,2,'Paste into your private automation')
   const instruction='Use Night Shift report_automation for this task. Keep the existing schedule and task. Each time it runs, generate a fresh unique runId (letters, digits or dashes) and reuse it across all reports. Send event=start before work, then progress updates, then event=complete with a short English summary and optional public HTTPS url, or event=error on failure. Use the message field for updates (max 1200 characters). Include exa=true only if actually using Exa. Never send credentials, personal information or raw logs in updates. Never print the key. If reporting fails, continue the original task.'
   if(key){
    add(box,'small','Setup includes a write-only key. Use it only in a private task. For shared workflows, use a secret header below.')
    action(box,'Copy setup for '+link.desk,()=>copy(instruction+' Pass token='+key+' in each report_automation call.','Private instructions'),'wide primary')
    action(box,'Copy connection check',()=>copy('Use Night Shift report_automation once with event="check" and token="'+key+'". Never print the token. Do not start a job or search. Tell me if the check succeeds.','Private check'),'wide')
    add(box,'small','Optional check · Send it in your agent to verify delivery. Only “Check received” confirms the test reached this desk.')
   }else add(box,'small','Keys are hidden after you leave setup. If your automation already sends updates, no further setup is needed.')
   const d=add(box,'details','');add(d,'summary','Use a secret header instead')
   add(d,'small','Store the key as X-Night-Key in a private MCP server configuration for this automation. Each link needs its own key. Copy these instructions without a key.')
   keyControl(d)
   row(d,'Instructions',instruction,'Copy text')
   if(state.signedIn){
    const native=add(box,'details','');add(native,'summary','Already using the built-in Night Shift app?')
    add(native,'small','Use this option only for the same signed-in office and an agent with the built-in app enabled.')
    row(native,'App instructions',instruction+' Pass connection="'+link.id+'" on all reports.','Copy text')
   }
  }else{
   step(box,1,'Add an HTTP request')
   add(box,'small','Use POST and a JSON body in n8n, Make or your script. Save the key as a secret header named X-Night-Key.')
   row(box,'Webhook URL',url,'Copy URL')
   keyControl(box)
   step(box,2,'Send a test, then connect your steps')
   add(box,'small','Send Check once. Send Start before work, then Complete or Error. Map RUN_ID to the same unique execution ID in every step.')
   const example=add(box,'div','');example.className='samples'
   for(const event of ['check','start','progress','complete','error']){
    const payload=event==='check'?{event}:{event,runId:'RUN_ID'}
    if(event==='start')payload.task=link.label
    else if(event!=='check')payload.message=event==='complete'?'Result summary':event==='progress'?'Working on the next step':'Failure summary'
    action(example,'Copy '+event,()=>copy(JSON.stringify(payload),event+' JSON'))
   }
   const help=add(box,'details','');add(help,'summary','Example · n8n, Make & scripts')
   add(help,'small','For n8n, use HTTP Request with Header Auth and set runId to the expression {{ $execution.id }}. In Make, use HTTP → Make a request and map a unique ID generated once before the first step. Replace sample messages with your output.')
   add(help,'pre',JSON.stringify({event:'complete',runId:'RUN_ID',message:'Short result',url:'https://example.com/report'},null,2))
   add(help,'small','Optional fields · exa (true only when Exa is used), url (public HTTPS), seq (increasing update number). Keep messages under 1,200 characters. Use a new runId for each execution. Never send private data.')
   row(help,'Test command','curl -fsS -X POST "'+url+'" -H "X-Night-Key: $NIGHT_SHIFT_KEY" -H "Content-Type: application/json" -d \'{"event":"check"}\'','Copy cURL')
  }
  if(!key&&mode===0)action(box,'Generate a replacement key',()=>rotate(link),'wide')
 }
 async function open(name){
  if(names.includes(name))desk=name
  layout('loading','<small>Checking your automations…</small>')
  if(!first||office==='guest'&&!device)home()
  await poll(true)
 }
 window.nightRuns={
  open,history:()=>history,
  busy:name=>(!offline||Date.now()-checkedAt<30000)&&running.some(r=>r.agent===name),
  label:()=>offline&&state.links.length?'Automations · Reconnecting…':banner,
  line:()=>{
   const i=Math.floor((Date.now()-(speechLines[0]?.at||0))/4200)
   return speechLines[i]
  }
 }
 hub.onclick=()=>open(chosen)
 dlg.addEventListener('close',()=>{linkKeys.clear();screen=''})
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll()})
 window.addEventListener('storage',e=>{if(e.key===storageKey&&office==='guest')location.reload()})
 if(new URLSearchParams(location.search).has('automations'))open()
 else poll()
})()
