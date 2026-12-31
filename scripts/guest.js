// Shared by localhost and the static export. No credentials or pairing codes
// go through a fork. Only explicit clicks navigate to the hosted office.
;(()=>{
 const hosted='https://night-shift.atakoylan.chatgpt.site/'
 const route=name=>hosted+'?connect='+(names.includes(name)?name.split(' ')[0].toLowerCase():'1')
 function show(name,automation=false){
  panel(automation?'Automations':'Guest preview','agents',
   '<p>Explore the room, try the desks and replay interviews here. Use the hosted office to connect your own agents and see live updates.</p>'+
   '<a id="goHosted" target="_blank" rel="noopener noreferrer"></a>'+
   '<button class="wide primary" id="sample">Replay a sample</button>')
  const a=$('#goHosted')
  a.href=automation?hosted+'?automations=1':route(name)
  a.textContent=automation?'Open Automations on the web ↗':'Open the web office ↗'
  $('#sample').onclick=replayVegas
 }
 function boardState(name){
  const link=$('#agentLink')
  if(!link)return
  link.href=route(name);link.textContent='Connect on the web ↗'
  $('#connectWeb').textContent='Guest mode'
  $('#watchWeb').hidden=true
  $('#connection').textContent='Guest preview · Copy a task to use in '+name+'. Live activity is available in the web office.'
  $('#submit').textContent='Copy task'
  $('#exaLink').textContent='Saved interviews · Guest preview'
 }
 window.officeAccount={
  open:show,signed:()=>false,hasPair:()=>false,boardState,paint:()=>boardState(chosen),
  async copyBrief(job){
   const text=[job.rules,job.prompt].filter(Boolean).join('\n\n'),out=$('#feedback')
   try{await navigator.clipboard.writeText(text);out.textContent='Copied. Paste into '+job.agent+'.'}
   catch{out.textContent='Select and copy the task.';const a=add(out,'textarea','');a.value=text;a.readOnly=true;a.select()}
  }
 }
 $('#account span').textContent='Guest'
 $('#account').onclick=()=>show(chosen)
 window.watchOffice=()=>show(chosen)
 window.nightRuns={open:()=>show(chosen,true),busy:()=>false,line:()=>null,history:()=>[],label:()=>''}
 $('#autoHub').onclick=window.nightRuns.open
 boardState(chosen)
 const q=new URLSearchParams(location.search)
 if(q.has('automations'))window.nightRuns.open()
 else if(q.has('connect'))show(names.find(n=>n.split(' ')[0].toLowerCase()===q.get('connect')))
})()
