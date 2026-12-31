;(()=>{
 if(local)return
 let deskName=liveDeskName||'Codex'
 let firstSnapshot=true,lastActive=Date.now()
 let current=new Map(),lastPhase='',connected=false,polling=false,timeout,expires=0,watch=webWatch,lastWatch=0
 function send(phase,s){
  const source=s.sources?.[0]
  const finding=phase==='end'&&source?{...source,verified:true,answer:s.answer}:undefined
  const detail={tool:'exa',phase,run:s.run,requester:s.requester,query:s.question,finding,monitored:true}
  document.dispatchEvent(new CustomEvent('gece:tool',{detail}))
 }
 function paint(){
  const label=$('#exaLink')
  if(label)label.textContent=connected?'Studio ready for Exa signals':'Studio signal unavailable'
 }
 function handle(snapshot){
  const initial=firstSnapshot;firstSnapshot=false
  const rows=snapshot.signals||(snapshot.run?[snapshot]:[])
  const next=new Map(rows.map(s=>[s.run,s]))
  const findings=rows.map(s=>({id:s.run,agent:s.requester,created:s.at,prompt:s.question||'Exa web search',
   status:({start:'running',end:'done',error:'failed'})[s.phase],
   result:s.answer||(s.phase==='error'?'Search failed.':s.phase==='end'?'Search complete. Open the requesting chat for the reply.':'Searching with Exa…'),
   links:(s.sources||[]).map(src=>({name:src.title,url:src.url}))}))
  let changed=false
  for(const old of current.values())if(!next.has(old.run)){
   if(old.phase==='start')send('cancel',old)
   changed=true
  }
  for(const s of [...rows].reverse()){
   const seen=current.get(s.run)
   if(seen?.phase===s.phase)continue
   changed=true
   if(s.archived||(!seen&&s.phase!=='start'&&(initial||s.age>=40000||s.at<boot-2000)))continue
   if(!seen)send('start',s)
   if(s.phase!=='start')send(s.phase,s)
  }
  current=next
  if(!changed)return
  window.studioFindings=findings
  window.studioFinding=findings[0]
  const lead=rows.find(s=>s.phase==='start')||rows[0]
  lastPhase=lead?.phase||''
  expires=lead&&!lead.archived?Date.now()+(lastPhase==='start'?Math.max(1000,28800000-lead.age):22500):0
  if(dlg.open&&$('#jobs'))refresh()
  statusUI()
 }
 async function poll(){
  clearTimeout(timeout)
  if(polling||document.hidden)return
  polling=true
  try{
   if(window.officeAccount&&!window.officeAccount.available()){
    await window.officeAccount.ready()
    if(!window.officeAccount.available()){if(current.size)handle({});connected=false;return}
   }
   const r=await fetch('/api/exa-status?last=1&all=1',{headers:window.officeAccount?.headers(),cache:'no-store',signal:AbortSignal.timeout(6000)})
   if(!r.ok)throw Error()
   const signal=await r.json()
   connected=signal.phase!=='offline'
   if(signal.phase==='offline'&&window.officeAccount?.signed())await window.officeAccount.ready()
   if(connected){handle(signal);if(signal.phase==='start')lastActive=Date.now()}
   if(watch&&connected&&window.officeAccount?.signed()&&Date.now()-lastWatch>20000){
    lastWatch=Date.now()
    fetch('/api/exa-watch',{method:'POST',headers:{'X-Studio':'watch'}}).catch(()=>{})
   }
  }catch{connected=false}
  finally{polling=false;paint();statusUI();if(!window.officeAccount||window.officeAccount.available()){
   const recent=Date.now()-lastActive<120000
   const delay=!connected?60000:lastPhase==='start'?3000:watch&&recent?5000:watch?15000:30000
   timeout=setTimeout(poll,delay)
  }}
 }
 window.stopOfficeWatch=name=>{
  if(name===deskName)watch=false
  if(!window.officeAccount?.available()){clearTimeout(timeout);connected=false;if(current.size)handle({})}else poll()
  statusUI()
 }
 window.watchOffice=name=>{deskName=name||'Codex';watch=true;lastActive=Date.now();poll()}
 window.exaStatusLabel=()=>Date.now()<expires?({start:'Exa · Searching',end:'Exa · Search complete',error:'Exa · Search failed'}[lastPhase]||''):
  !watch?'':window.officeAccount&&!window.officeAccount.available()?'Set up '+deskName+' to watch live':
  window.officeAccount&&!window.officeAccount.signed()&&!window.officeAccount.hasPair(deskName)?'Set up '+deskName+' to watch live':
  !connected?'Connecting to the studio…':lastPhase==='end'&&window.studioFinding?.agent===deskName?deskName+' · View research':lastPhase==='error'&&window.studioFinding?.agent===deskName?'Exa · Search failed':
  window.officeAccount?.hasPair(deskName)&&!window.officeAccount?.checked(deskName)?deskName+' · Waiting for agent':deskName+' · Waiting for Exa'
 document.addEventListener('visibilitychange',poll)
 if(window.officeAccount)beacon.onclick=()=>{
  if(window.nightRuns?.label())return window.nightRuns.open()
  const target=exaRack.pose.requester||(watch?deskName:window.studioFinding?.agent)||deskName
  if(window.officeAccount.signed()||window.officeAccount.hasPair(target))board(target)
  else window.officeAccount.open(target)
 }
 poll()
})()
