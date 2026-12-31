;(()=>{
 if(local)return
 let deskName='Codex'
 let lastRun='',lastPhase='',connected=false,polling=false,timeout,expires=0,watch=webWatch,lastWatch=0
 function send(phase,s){
  const source=s.sources?.[0]
  const finding=phase==='end'&&source?{...source,verified:true,answer:s.answer}:undefined
  const detail={tool:'exa',phase,run:s.run,requester:s.requester,query:s.question,finding}
  document.dispatchEvent(new CustomEvent('gece:tool',{detail}))
 }
 function paint(){
  const label=$('#exaLink')
  if(label)label.textContent=connected?'Studio ready for Exa signals':'Studio signal unavailable'
 }
 function handle(s){
  if(lastPhase==='start'&&s.phase==='idle'&&Date.now()>=expires){
   lastPhase='';window.studioFinding=undefined
   if(dlg.open&&$('#jobs'))refresh()
  }
  if(!s.run||!['start','end','error'].includes(s.phase)||s.run===lastRun&&s.phase===lastPhase)return
  const fresh=s.run!==lastRun
  const status={start:'running',end:'done',error:'failed'}[s.phase]
  window.studioFinding={id:s.run,agent:s.requester,created:s.at,prompt:s.question||'Exa web search',status,
   result:s.answer||(s.phase==='error'?'Search failed.':s.phase==='end'?'Search complete. Open the requesting chat for the reply.':'Searching with Exa…'),
   links:(s.sources||[]).map(src=>({name:src.title,url:src.url}))}
  if(dlg.open&&$('#jobs'))refresh()
  const animate=!fresh||s.phase==='start'||s.age<20000&&s.at>=boot-2000
  lastRun=s.run;lastPhase=s.phase
  if(!animate)return
  if(fresh)send('start',s)
  expires=Date.now()+(lastPhase==='start'?Math.max(1000,120000-s.age):22500)
  if(lastPhase!=='start')send(lastPhase,s)
  statusUI()
 }
 async function poll(){
  clearTimeout(timeout)
  if(polling||document.hidden)return
  polling=true
  try{
   if(window.officeAccount&&!window.officeAccount.signed()){
    const data=await window.officeAccount.ready()
    if(!data?.signedIn){connected=false;return}
   }
   const r=await fetch('/api/exa-status',{cache:'no-store',signal:AbortSignal.timeout(6000)})
   if(!r.ok)throw Error()
   const signal=await r.json()
   connected=signal.phase!=='offline'
   if(signal.phase==='offline'&&window.officeAccount?.signed())await window.officeAccount.ready()
   if(connected)handle(signal)
   if(watch&&connected&&Date.now()-lastWatch>20000){
    lastWatch=Date.now()
    fetch('/api/exa-watch',{method:'POST',headers:{'X-Studio':'watch'}}).catch(()=>{})
   }
  }catch{connected=false}
  finally{polling=false;paint();statusUI();if(!window.officeAccount||window.officeAccount.signed()||watch)timeout=setTimeout(poll,connected?(watch?1100:2800):6000)}
 }
 window.watchOffice=name=>{deskName=name||'Codex';watch=true;poll()}
 window.exaStatusLabel=()=>Date.now()<expires?({start:'Exa · Searching',end:'Exa · Search complete',error:'Exa · Search failed'}[lastPhase]||''):
  !watch?'':window.officeAccount&&!window.officeAccount.signed()?'Sign in to watch your desk':!connected?'Connecting to the studio…':lastPhase==='end'?window.studioFinding.agent+' · View research':lastPhase==='error'?'Exa · Search failed':deskName+' · Waiting for Exa'
 document.addEventListener('visibilitychange',poll)
 if(window.officeAccount)beacon.onclick=()=>window.officeAccount.signed()?board(exaRack.pose.requester||window.studioFinding?.agent||deskName):window.officeAccount.open(deskName)
 poll()
})()
