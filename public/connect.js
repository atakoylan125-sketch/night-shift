// The sign-in sheet never accepts a chat password or browser session cookie.
;(()=>{
 const web=window.webAgents
 if(!web)return
 const btn=(p,t,f,cls='')=>{const b=add(p,'button',t);b.type='button';b.className=cls;b.onclick=async()=>{
  if(b.disabled)return
  b.disabled=true
  try{await f()}catch(e){message(e.name==='TypeError'?'Could not reach the service. Check your network and try again.':e.message)}
  finally{b.disabled=false}
 };return b}
 const link=(p,t,href)=>{const a=add(p,'a',t);a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a}
 const input=(p,hint,secret=true)=>{
  const el=add(p,'input','')
  el.type=secret?'password':'text';el.placeholder=hint;el.autocomplete='off';el.spellcheck=false;el.maxLength=480
  el.setAttribute('aria-label',hint);return el
 }
 function message(s){const el=$('#directFeedback');if(el)el.textContent=s}
 function row(box,name,txt){
  const r=add(box,'section','');r.className='cloudLine'
  const text=add(r,'div','');add(text,'strong',name);add(text,'small',txt)
  return r
 }
 window.showConnections=({desk,draft,back,problem,onTask})=>{
  panel('Connect your agents','agents','<div id="directSetup"><div id="cloudBody"></div><small id="directFeedback" role="status"></small><div id="setupBottom"></div></div>')
  const box=$('#cloudBody'),bottom=$('#setupBottom')
  const again=()=>window.showConnections({desk,draft,back,onTask})
  const remember=add(box,'label','');remember.className='remember'
  const keep=add(remember,'input','');keep.type='checkbox';keep.checked=true
  remember.append('Remember API keys on this browser for 30 days')
  const chats=row(box,'Pair your chat','Choose your own chat for Exa research. You may need to confirm each question there.')
  const seats=add(chats,'div','');seats.className='cloudActions chatSeats'
  for(const n of ['ChatGPT','Codex','Claude Code','Devin']){
   const b=btn(seats,window.webChat?.paired(n)?n+' ✓':n,()=>window.webChat.show(n,draft))
   b.dataset.desk=n
  }
  function devin(){
   if(web.connected('Devin')){
    const section=row(box,'Devin','Connected to your organization. Sessions may use credits.')
    const actions=add(section,'div','');actions.className='cloudActions'
    btn(actions,'New task',()=>onTask('Devin'),'primary')
    btn(actions,'Disconnect',async()=>{await web.forget('devin');again()})
    return
   }
   const detail=add(box,'details','');detail.className='cloudLine';detail.open=desk==='Devin'
   add(detail,'summary','Devin API · Optional')
   add(detail,'small','Use a dedicated Member service key from Settings → Devin API. Your organization pays for sessions. This site relays the key to Devin without saving it on the server.')
   link(detail,'Open Devin','https://app.devin.ai/')
   const org=input(detail,'Organization ID',false),key=input(detail,'Devin service key · cog_…')
   btn(detail,'Connect Devin',async()=>{
    if(!org.value.trim()||!key.value.trim())return message('Enter the organization ID and service key from Devin.')
    message('Checking access…')
    const saved=await web.connect('devin',{key:key.value.trim(),org:org.value.trim()},keep.checked)
    key.value='';onTask('Devin')
    if(!saved)message('Connected for this tab only.')
   },'wide primary')
  }
  devin()
  const ex=add(box,'details','');ex.className='cloudLine';ex.open=back==='search'
  add(ex,'summary',web.personal()?'Exa · Key saved':'Exa account · Optional')
  if(web.personal()){
   add(ex,'small','Choose when to use your personal key on each task.')
   btn(ex,'Forget Exa key',async()=>{await web.forget('exa');again()},'wide')
  }else{
   add(ex,'small','Free search works without a key up to Exa’s daily limit. A personal key uses your own Exa credits. Exa verifies it on the first search.')
   link(ex,'Get your Exa API key','https://dashboard.exa.ai/api-keys')
   const key=input(ex,'Exa API key')
   btn(ex,'Save Exa key',async()=>{
    const saved=await web.connect('exa',{key:key.value.trim()},keep.checked)
    key.value='';onTask(desk,back!=='task')
    message(saved?'Select your Exa key to use it on this search.':'Key available in this tab only.')
   },'wide')
  }
  box.append(remember)
  if(problem)message(problem)
  const foot=add(bottom,'div','');foot.className='directFoot'
  btn(foot,back?'Back to task':'Search with Exa',()=>onTask(desk,!back||back==='search'))
  link(foot,'Privacy & data','./privacy.html')
 }
})()
