// Recorded demonstrations only. No search, model, account or desktop client.
;(()=>{
 const repo='https://github.com/atakoylan125-sketch/night-shift'
 const samples={
  Codex:{
   bio:'Milo finds references and turns them into short creative briefs.',
   task:'Find three visual references for a rainy night shoot in Tokyo.',
   question:'Exa, three rainy nights in Tokyo?',check:'Looking through the contact sheets…',
   answer:'Try a crossing, a lantern alley and the last train.',
   reply:'Three frames for the Tokyo shoot. Ready!',
   result:[
    ['Shibuya crossing','Shoot through a rain-streaked taxi window. Let white umbrellas drift across the red pedestrian signal.'],
    ['A lantern alley in Shinjuku','Set the lens just above a puddle. Hold on the amber reflections until a bicycle cuts through them.'],
    ['The last train at Kōenji','Frame a lone figure under cool platform lights. Keep the rain in focus as the train slips past.']
   ]},
  'Claude Code':{
   bio:'Nova breaks a performance into shots that cut together.',
   task:'Plan three angles on an actor reaching for a glass. Keep the gesture continuous.',
   question:'Exa, where should I cut this gesture?',check:'Checking the continuity notes…',
   answer:'Match the fingers, then the rim of the glass.',
   reply:'Three angles. One continuous gesture.',
   result:[
    ['01 · Wide, 35 mm','Start with the glass on frame right. Cut as the actor’s right hand leaves the table.'],
    ['02 · Insert, 85 mm','Stay on the same side of the action. Match the hand moving right and cut as the fingertips touch the rim.'],
    ['03 · Profile, 50 mm','Pick up the same grip. Let the actor lift the glass, hesitate and look off screen.']
   ]},
  Devin:{
   bio:'Pixel maps a product idea to the smallest useful implementation.',
   task:'Plan how a new robot name should appear throughout a personal office.',
   question:'Exa, where do robot names appear?',check:'Reading the interface notes…',
   answer:'Name tags, bubbles, tasks and results.',
   reply:'I mapped the rename and a test for it.',
   result:[
    ['Keep an ID for each desk','Give each robot a permanent seat ID. Store its name and provider separately.'],
    ['Read one shared profile','Use the display name in tags, speech, settings, progress and results. Refresh every view when a name changes.'],
    ['Check persistence','Rename Milo to Panter. Reload, then run two desks with the same provider and confirm their results stay separate.']
   ]}
 }
 let playing=null,finished=null
 const createLabel='Create Your Own Office ↗'
 function setup(){
  panel('Create Your Own Office','agents','<div class="office"><p>Run Night Shift on your computer. Give your robots names and connect the agents you already use.</p><div class="sampleCard"><strong>Before you start</strong><p>You’ll need Node.js 22.13 or later and the command-line app for the agent you choose. Your provider’s usage limits and fees apply.</p></div>'+
   '<a class="primary cta" rel="noopener noreferrer" target="_blank" href="'+repo+'#make-it-yours">Get Night Shift on GitHub ↗</a>'+
   '<div class="actions"><a href="'+repo+'/archive/refs/heads/main.zip" rel="noopener noreferrer">Download ZIP</a><button id="backDemo">Back to Demo</button></div></div>')
  $('#backDemo').onclick=()=>dlg.close()
 }
 function view(id,general=false,exa=false){
  focusDesk(id)
  const sample=samples[id],p=profiles[id],who=exa?'Exa':p.name
  const tabs=general?'<div class="deskTabs">'+names.map((key,i)=>'<button data-seat="'+i+'" aria-pressed="'+(key===id)+'">'+displayName(key)+'</button>').join('')+'</div>':''
  const role=exa?'Research assistant · Milo’s desk':providerTitle(id)+' · '+p.role
  panel(who,'agents','<div class="office" id="meet">'+tabs+'<div class="eyebrow"><span>Demo</span>'+role+'</div>'+
    '<p>'+(exa?'Exa flies from the bookshelf to deliver references to Milo.':sample.bio)+'</p>'+
    '<div class="sampleCard"><strong>Sample task</strong><p>'+sample.task+'</p></div>'+
    '<button class="primary wide" id="watch">'+(exa?'Watch Exa Help':'Watch '+who+' Work')+'</button>'+
    '<button class="subtle wide" id="makeOffice">'+createLabel+'</button></div>')
  if(general)document.querySelectorAll('[data-seat]').forEach(b=>b.onclick=()=>view(names[+b.dataset.seat],true))
  $('#watch').onclick=()=>start(id)
  $('#makeOffice').onclick=setup
 }
 function start(id){
  notice=null;playing=id;finished=null
  replayWith(id,{...samples[id],recorded:true})
  statusUI()
 }
 function result(id){
  const s=samples[id]
  panel(displayName(id)+' · Sample Result','agents','<div class="office"><div class="eyebrow">Demo · Recorded task</div><p>'+s.task+'</p>'+
    '<ol class="sampleCard">'+s.result.map(([label,body])=>'<li><strong>'+label+'</strong><p>'+body+'</p></li>').join('')+'</ol>'+
    '<button class="primary wide" id="again">Replay</button><button class="subtle wide" id="makeOffice">'+createLabel+'</button></div>')
  $('#again').onclick=()=>start(id);$('#makeOffice').onclick=setup
 }
 window.demoPlaying=()=>playing
 window.demoLabel=()=>playing?'Demo · Recorded task':finished?'View Sample Result':''
 window.demoFrame=()=>{
  if(playing&&!exaRack.active){
   finished=playing;playing=null
   notice={agent:finished,by:displayName(finished),text:samples[finished].reply,at:Date.now()}
   statusUI()
  }
 }
 window.visitDesk=id=>view(id)
 window.visitExa=()=>view('Codex',false,true)
 window.meetTeam=()=>view(chosen,true)
 window.openResult=()=>{if(finished)result(finished);else if(playing)focusDesk(playing)}
 $('#account').onclick=setup
 $('#newTask').onclick=window.meetTeam
 $('#btn-agents').lastChild.nodeValue='Team'
 $('#btn-agents').setAttribute('aria-label','Meet the Team')
 const q=new URLSearchParams(location.search),key=q.get('replay')
 const id=names.find(k=>[k.split(' ')[0].toLowerCase(),displayName(k).toLowerCase()].includes(key))
 if(id)start(id)
 else if(q.has('exa'))window.visitExa()
 else if(q.has('team'))window.meetTeam()
})()
