// In the hosted studio, briefs stay on this device. Only the local companion can dispatch them.
const local=location.hostname==='127.0.0.1'&&location.port==='48763',names=team.map(p=>p.name)
// Four independent web desks, three physical seats. The first monitor follows
// the selected OpenAI desk. Drafts, reports and pairing codes stay separate.
if(!local)names.push('ChatGPT')
const firstSeat=name=>name==='ChatGPT'||name==='Codex'
const agentButton=name=>document.getElementById(firstSeat(name)?'Codex':name.replaceAll(' ',''))
const agentByName=name=>firstSeat(name)?codex:team.find(p=>p.name===name)
function showSeat(name){
 if(local||!firstSeat(name)||codex.name===name)return
 codex.name=name
 const tag=agentButton(name)
 tag.textContent=name
 tag.setAttribute('aria-label',callerView?'Replay a search with '+name:name)
 tag.classList.toggle('chat-seat',name==='ChatGPT')
 codex.color=name==='ChatGPT'?'a8ccff':'8ee7dd'
 codex.led=name==='ChatGPT'?'91bcff':'70ffd9'
}
let chosen='Codex',health={},jobs=[],lastGood=0,storeData={rules:'',drafts:[],ChatGPT:'',Codex:'','Claude Code':'',Devin:''},pending=false
let storeKey=''
function loadBriefs(key){
 storeKey=key
 try{
  const data=JSON.parse(localStorage.getItem(key)||'{}')
  if(Array.isArray(data.drafts)){
   const recent=data.drafts.filter(item=>item.created>Date.now()-72*3600000)
   if(recent.length!==data.drafts.length){data.drafts=recent;localStorage.setItem(key,JSON.stringify(data))}
  }
  Object.assign(storeData,data)
 }catch{}
}
if(local)loadBriefs('briefs-v2')
const persist=()=>{try{if(!storeKey)return;localStorage.setItem(storeKey,JSON.stringify(storeData))}catch{saved=false}}
const liveLines=new Map(),received=new Set()
let watchId=''
function ingest(data){
 watchId=data.watching||''
 const lines=data.lines||[]
 for(const row of lines){
  if(!names.includes(row.agent)||!row.text||Date.now()-row.at>12500)continue
  liveLines.set(row.agent,row)
 }
 for(const item of data.signals||[]){
  if(received.has(item.seq)||Date.now()-item.at>120000)continue
  received.add(item.seq)
  if(received.size>1024)received.delete(received.values().next().value)
  document.dispatchEvent(new CustomEvent('gece:tool',{detail:item}))
 }
}
function newestLine(){
 const note=window.nightRuns?.line()||window.toolShelf?.note()
 if(note)return note
 if(!live())return
 return [...liveLines.values()].filter(r=>Date.now()-r.at<12500).sort((a,b)=>b.at-a.at)[0]
}
const statusText={stale:'No recent update',draft:'Draft',starting:'Connecting',running:'Working',done:'Complete',failed:'Failed',wait:'Waiting for a reply',interrupted:'Interrupted',unknown:'Status unavailable',paused:'Paused',stopped:'Stopped'}
const activeJob=name=>jobs.find(j=>j.agent===name&&['starting','running'].includes(j.status))
const live=()=>local&&Date.now()-lastGood<6500
// This read-only status channel never enters dispatch() or the job archive.
const previews=new Map()
let lastReplyAt=0,replyEndedUntil=0
const boot=Date.now()
function previewing(name=codex.name){return Date.now()<(previews.get(name)||0)}
function chatLine(){
 if(!chatSeen)return Date.now()-boot<4000?'Checking connection':'Extension offline'
 if(Date.now()-chatSeen>12000)return 'Connection lost'
 return chatState==='off'?'No chat found':chatState==='busy'?'Writing a reply':'Tab connected'
}
function connectionHint(){
 const state=chatLine()
 if(state==='Extension offline'||state==='Connection lost')return 'To show live replies, enable the studio extension in the same Chrome profile as ChatGPT and refresh this tab.'
 if(state==='No chat found')return 'The extension is connected. Refresh your ChatGPT tab and check that tracking is on.'
 if(state==='Checking connection')return 'Checking the studio extension…'
 return 'ChatGPT · '+state+(lastReplyAt?' · Last active at '+new Date(lastReplyAt).toLocaleTimeString('en-GB'):' · Waiting for the first reply.')
}
let chatState='off',chatSeen=0,external=[]
const phaseNames={command:'Running a command',edit:'Editing a file',tool:'Using a tool',work:'Working',permission:'Waiting for approval'}
function chatStatus(){return Date.now()-chatSeen<=12000?chatState:'off'}
function localPhases(){return live()?external:[]}
function chatActivity(){return chatStatus()==='busy'}
function cliActivity(){return localPhases().some(x=>x!=='permission')}
function awaiting(){return localPhases().includes('permission')}
const busy=name=>!!window.nightRuns?.busy(name)||!!window.studioFindings?.some(j=>j.agent===name&&j.status==='running')||(live()&&!!activeJob(name))||previewing(name)||exaRack.pose.requester===name||(name==='Codex'&&(chatActivity()||cliActivity()))
function signalText(){
 const bits=[];const scene=exaRack.pose
 if(window.nightRuns?.label())bits.push(window.nightRuns.label())
 if(live()&&watchId)bits.push('Devin · Following session')
 if(scene.preview)bits.push(scene.requester+' · Exa replay'+(scene.point>.25?' · '+(firstSeat(scene.requester)?(scene.finding?.film||'Page 19'):scene.requester==='Devin'?'Gone Girl':'Dunkirk'):''))
 else if(scene.active)bits.push(scene.requester+' · '+(window.exaStatusLabel?.()||'Exa'))
 else if(window.exaStatusLabel?.())bits.push(window.exaStatusLabel())
 const previewNames=names.filter(previewing)
 if(previewNames.length)bits.push((previewNames.length===3?'All agents':previewNames.join(' + '))+' · Preview')
 else if(chatStatus()!=='off')bits.push('ChatGPT · '+chatLine())
 const phases=localPhases()
 for(const k of new Set(phases))bits.push('Codex · '+phaseNames[k])
 if(live())for(const name of names)if(activeJob(name))bits.push(name+' · '+statusText[activeJob(name).status])
 return bits.join('   /   ')
}
const beacon=document.createElement('button')
beacon.id='activity';beacon.hidden=true;beacon.onclick=()=>board(exaRack.pose.requester||names.find(previewing)||'Codex')
document.body.append(beacon)
function statusUI(){
 let text=signalText()
 if(beacon.textContent!==text)beacon.textContent=text
 beacon.hidden=!text
 beacon.classList.toggle('working',names.some(busy))
 beacon.classList.toggle('waiting',awaiting())
 let slot=$('#signalInfo')
 if(slot){
  slot.hidden=!local||chosen!=='Codex'
  const hint=connectionHint()
  if(slot.textContent!==hint)slot.textContent=hint
  $('#tryMotion').disabled=busy(chosen)
  $('#previewAll').disabled=team.every(p=>busy(p.name))
  const exa=$('#fetchExa')
  exa.disabled=exaRack.active
  if($('#vegasReplay'))$('#vegasReplay').disabled=exaRack.active
  exa.textContent=exaRack.active?'Exa is busy':'Replay Exa search with '+chosen
 }
}
document.addEventListener('gece:chat',e=>{
 if(!['ready','busy','off'].includes(e.detail))return
 if(e.detail==='ready'&&chatActivity())replyEndedUntil=Date.now()+3500
 if(e.detail!=='ready')replyEndedUntil=0
 chatState=e.detail;chatSeen=Date.now()
 if(e.detail==='busy'){lastReplyAt=chatSeen;previews.delete('Codex')}
 statusUI()
})
setInterval(statusUI,1000)

const speech=document.createElement('div')
speech.id='codexSpeech'
speech.setAttribute('role','status')
document.body.append(speech)
function codexSpeech(){
 const scene=exaRack.pose
 const line=newestLine()
 const useLine=line&&(!scene.active||!scene.text||scene.preview||line.at>Date.now()-2900)
 const requester=agentByName(useLine?line.agent:scene.requester)||codex
 const showing=useLine||scene.active&&scene.text
 const isExa=!useLine&&showing&&scene.speaker==='Exa'
 speech.classList.toggle('exa-voice',!!isExa)
 speech.style.setProperty('--cream',isExa?'#2333dc':showing?'#'+requester.color:'#b4f6e9')
 speech.classList.toggle('from-task',!!useLine)
 if(useLine)speech.setAttribute('data-by',line.by)
 const message=useLine?(line.text.length>156?'… '+line.text.slice(-152):line.text):showing?scene.text:scene.active?'':chatActivity()?'Writing a reply…':previewing()?'Preview · Writing a reply…':
  chatStatus()==='ready'&&Date.now()<replyEndedUntil?'Reply ready.':''
 if(speech.textContent!==message)speech.textContent=message
 if(!message&&!speech.hasAttribute('data-live')){speech.style.display='none';return}
 // In top view keep the keyboard and the hands clear of the speech bubble.
 const overhead=clamp((el-.62)/.36,0,1)
 const [x,y]=isExa?project(...exaRack.crown):showing?project(...requester.crown):project(codex.x,35,codex.z-1-24*overhead)
 if(x<0||x>W||y<0||y>H){speech.style.display='none';return}
 // Reserve both silhouettes during dialogue, regardless of zoom or view angle.
 let cx=x*innerWidth/W,bottom=y*canvas.clientHeight/H
 if(showing&&!useLine){
  const [otherX,otherY]=project(...(isExa?requester.crown:exaRack.crown))
  const dx=cx-otherX*innerWidth/W
  if(abs(dx)<speech.offsetWidth/2+S*innerWidth/W*9){
   if(!isExa&&scene.age<1.7&&abs(dx)>55)cx+=Math.sign(dx)*max(0,speech.offsetWidth/2-36)
   else bottom=min(bottom,otherY*canvas.clientHeight/H)
  }
 }
 pin(speech,cx,bottom-(showing?16:0))
 const tail=clamp(x*innerWidth/W-parseFloat(speech.style.left)+speech.offsetWidth/2,13,max(13,speech.offsetWidth-13))
 speech.style.setProperty('--tail',tail+'px')
 if(speech.hasAttribute('data-live'))speech.style.top=max(speech.offsetHeight+12,parseFloat(speech.style.top))+'px'
}
function placeLabels(){
 if(exaRack.pose.active&&firstSeat(exaRack.pose.requester))showSeat(exaRack.pose.requester)
 else if(busy('Codex')&&!busy('ChatGPT'))showSeat('Codex')
 else if(busy('ChatGPT')&&!busy('Codex'))showSeat('ChatGPT')
 else showSeat(chosen)
 if(callerView&&exaRack.active)endChoice(false)
 exaRack.pinLabel()
 codexSpeech()
 if(callerView){
  const [x,y]=project(...exaRack.crown)
  const left=x*innerWidth/W
  pin(ask,left,y*canvas.clientHeight/H-13)
  ask.style.setProperty('--tail',clamp(left-parseFloat(ask.style.left)+ask.offsetWidth/2,14,ask.offsetWidth-14)+'px')
 }
 const placed=[]
 for(const p of team){
  const id=p.name,pos=p,el=agentButton(id)
  const [x,y]=project(pos.x,1,pos.z+10)
  el.hidden=y>H*.87||x<0||x>W||y<0
  el.classList.toggle('busy',busy(id));el.classList.toggle('waiting',id==='Codex'&&awaiting())
  el.title=callerView?'Replay with '+id:id+' · '+(previewing(id)?'Preview':id==='Codex'&&awaiting()?'Waiting for approval':busy(id)?'Working':'Sleeping')
  if(el.hidden)continue
  const width=el.offsetWidth,xx=clamp(x*innerWidth/W,width/2+3,innerWidth-width/2-3)
  let yy=y*canvas.clientHeight/H+2
  for(const prev of placed)if(abs(xx-prev.x)<(width+prev.width)/2+3&&abs(yy-prev.y)<prev.height+2)yy=prev.y+prev.height+2
  el.style.left=xx+'px';el.style.top=yy+'px'
  placed.push({x:xx,y:yy,width,height:el.offsetHeight})
 }
}
async function api(path,data){
 let r=await fetch('/api/'+path,{method:data?'POST':'GET',headers:{'X-Studio':'office-v1','Content-Type':'application/json'},body:data?JSON.stringify(data):undefined,cache:'no-store',signal:AbortSignal.timeout(14000)})
 let j=await r.json();if(!r.ok)throw Error(j.error||'The local companion could not complete this request.');return j
}
let syncing=false
async function sync(){
 if(!local||syncing)return
 syncing=true
 try{
 let data=await api('state')
 for(let j of data.jobs){let old=jobs.find(k=>k.id===j.id)
 if(old&&j.status!==old.status&&['wait','done','failed'].includes(j.status))say(j.agent+' · '+statusText[j.status],agentByName(j.agent)||codex,5)}

 ingest(data);jobs=data.jobs;health=data.ready;lastGood=Date.now();external=(data.activity||[]).filter(p=>Object.hasOwn(phaseNames,p));statusUI()
 }catch{}finally{syncing=false;if(dlg.open&&$('#jobs'))refresh()}
}
function replayVegas(){
 if(exaRack.active)return
 focusDesk('Codex')
 exaRack.toggle('Codex',{verified:true,film:'Blade Runner 2049',title:'Deakins · Las Vegas',url:'https://theasc.com/article/uncanny-valley-blade-runner-2049/',
  question:'How did Deakins light Vegas?',answer:'Red lens filters, green side lights and smoke.'})
}
function replayWith(name){
 if(!names.includes(name)||exaRack.active)return
 focusDesk(name)
 exaRack.toggle(name)
}
function focusDesk(name){
 showSeat(name)
 endChoice(false)
 chosen=name
 if(dlg.open)dlg.close()
 // Keep both the caller and the shelf visible even after zooming in on another desk.
 cam=.32;el=.48
 const center=(-110+agentByName(name).x+19)/2,focus=frontZ(52)-roomMidZ
 px=center*cos(cam)-focus*sin(cam)
 py=(center*sin(cam)+focus*cos(cam))*sin(el)+10*cos(el)
 zoom=min(2.18,221/(agentByName(name).x+147),innerWidth/innerHeight<.85?1.6:2.18)
 dirty=true;until=0
}
// The room is the chooser. Use the existing desk labels and the robots themselves.
let callerView=null
const ask=document.createElement('div')
ask.id='bookQuestion'
ask.setAttribute('role','status')
ask.hidden=true
document.body.append(ask)
function endChoice(restore=true){
 if(!callerView)return
 if(restore){[cam,el,zoom,px,py]=callerView;dirty=true}
 callerView=null
 ask.hidden=true
 ask.textContent=''
 document.body.classList.remove('passing-book')
 $('#exa').setAttribute('aria-pressed','false')
 for(const {name:id} of team)agentButton(id).setAttribute('aria-label',id)
 tip.style.display='none'
}
function chooseCaller(){
 if(callerView)return endChoice()
 if(exaRack.active||dlg.open)return
 callerView=[cam,el,zoom,px,py]
 until=0;tip.style.display='none'
 // Frame the full row, leaving the room lit and the shelf in view.
 cam=.23;el=.415;zoom=innerWidth<365?2.03:1.83
 const focus=frontZ(58)-roomMidZ,center=-47
 px=center*cos(cam)-focus*sin(cam)
 py=(center*sin(cam)+focus*cos(cam))*sin(el)+11*cos(el)
 dirty=true
 document.body.classList.add('passing-book')
 ask.hidden=false
 ask.textContent='Who’s it for?'
 $('#exa').setAttribute('aria-pressed','true')
 for(const {name:id} of team)agentButton(id).setAttribute('aria-label','Replay a search with '+id)
}
function deskAction(name){if(callerView)replayWith(name);else board(name)}
function board(name){
 if(names.includes(name))chosen=name
 panel('Agent desks','agents',`
  <div class="row" id="agentTabs"></div><div class="seatModes" role="group" aria-label="Choose how to use this desk" id="seatModes" hidden></div>
  ${local?'':'<small id="launchHint"></small><div class="providerActions"><a id="agentLink" target="_blank" rel="noopener noreferrer"></a><button id="connectWeb">Live setup</button></div><div class="row"><button id="yourTools">My tools</button><button id="automateDesk">Automations</button><button id="watchWeb">Watch desk</button></div><section id="latestNote" hidden></section>'}
  <small id="connection"></small>
  <details id="shared"><summary>Shared instructions</summary>
   <textarea rows="3" maxlength="2500" id="rules" aria-label="Shared instructions" placeholder="What should your agents know?"></textarea>
   <small>These instructions go with every new task. Keep passwords and API keys out of this field.</small>
  </details>
  ${local?'<label id="researchChoice"><input type="checkbox" id="researchFirst"> Search with Exa first</label>':''}
  <textarea id="brief" maxlength="5000" aria-label="Task" rows="3" placeholder="Describe the task…"></textarea>
  <div class="row"><button id="draft">Save draft</button><button class="primary" id="submit"></button></div>
  <small id="feedback" role="status"></small><div id="setup"></div><small id="signalInfo"></small><div id="jobs"></div>
  <details id="examples"><summary>Previews &amp; saved interviews</summary>
  <details id="deakins" hidden>
   <summary>Research notes · Blade Runner 2049</summary>
   <small>Codex + Exa · Saved interviews</small>
   <button class="wide" id="vegasReplay">Replay this search · No new lookup</button>
   <p>How did Roger Deakins create the orange light in Las Vegas?</p>
   <p>For the casino approach, Deakins used a custom Tiffen filter combining Lee 790 Moroccan Pink and 105 Orange. He left 250 overhead space lights unfiltered, used 20 green-gelled Maxi-Brutes at the sides for yellow highlights in the sky, and filled the stage with smoke.</p>
   <a href="https://theasc.com/article/uncanny-valley-blade-runner-2049/" target="_blank" rel="noopener noreferrer">Read the interview · American Cinematographer ↗</a>
   <p>Where did the color come from? Deakins and Villeneuve took inspiration from photographs of the Sydney Opera House shrouded in red dust during a storm.</p>
   <a href="https://variety.com/2017/artisans/awards/blade-runner-2049-roger-deakins-interview-1202579857/" target="_blank" rel="noopener noreferrer">Deakins on the reference · Variety ↗</a>
  </details>
  <div class="row" id="motion"><button id="tryMotion">Preview agent</button><button id="previewAll">Preview team</button></div>
  <button class="wide" id="fetchExa"></button>
  <details id="extraStudy" hidden><summary>Research notes</summary><p></p><a target="_blank" rel="noopener noreferrer"></a></details><details id="study"><summary>Research notes · Tarantino at Video Archives</summary>
   <small>Exa · Research specialist</small>
   <p>At the video store, Quentin Tarantino would study a customer’s past rentals, recommend a film and wait to hear what they thought. That was how he got to know an audience beyond himself.</p>
   <a href="https://danratherjournalist.org/sites/default/files/documents/2015%20325%20Quentin%20Tarantino%2011%2024.pdf#page=19" target="_blank" rel="noopener noreferrer">Dan Rather interview · Page 19 ↗</a>
   <a href="https://www.vulture.com/2015/08/quentin-tarantino-on-working-in-a-video-store.html" target="_blank" rel="noopener noreferrer">Video store stories · Vulture ↗</a>
   <details id="archive"><summary>Original Codex recording · 6 sources</summary>
    <video src="/Night-Shift-Exa.mp4" controls muted playsinline preload="none" aria-label="Original search recording"></video>
   </details>
   <small id="exaLink">Checking studio connection…</small>
  </details>
  </details>`)
 if(local)for(const n of names)add($('#agentTabs'),'button',n).onclick=()=>choose(n)
 else window.seatPicker.mount($('#agentTabs'),$('#seatModes'),chosen,choose)
 if(!local){
  $('#automateDesk').onclick=()=>window.nightRuns.open(chosen)
  const manual=add($('#setup'),'details','')
  manual.id='manualReply'
  manual.innerHTML='<summary>Show a reply from your chat</summary><textarea rows="3" maxlength="3000" aria-label="Paste a reply" placeholder="Paste a reply here…"></textarea><button class="wide">Show at desk</button><small>Only you see this pasted reply. It stays in this tab.</small>'
  const replies=new Map(),field=manual.querySelector('textarea')
  field.oninput=()=>replies.set(chosen,field.value)
  manual.querySelector('button').onclick=()=>{
   const reply=field.value.trim()
   if(!reply){field.focus();return}
   window.toolShelf.showReply(chosen,chosen,reply)
  }
  manual.restore=name=>{field.value=replies.get(name)||''}
  $('#yourTools').onclick=()=>window.toolShelf.open($('#brief').value,chosen)
  $('#watchWeb').onclick=()=>{if(!window.officeAccount?.signed()&&!window.officeAccount?.hasPair(chosen))return window.officeAccount?.open(chosen);focusDesk(chosen);window.watchOffice?.(chosen)}
  $('#connectWeb').onclick=()=>window.officeAccount?.open(chosen)
  window.officeAccount?.paint()
 }
 $('#vegasReplay').onclick=replayVegas
 const film=$('#study video')
 $('#archive').ontoggle=()=>{if(!$('#archive').open)film.pause()}
 $('#study').ontoggle=()=>{if(!$('#study').open)film.pause()}
 dlg.addEventListener('close',()=>film.pause(),{once:true})
 $('#fetchExa').onclick=()=>{replayWith(chosen)}
 function preview(list){
  for(const n of list)if(!busy(n))previews.set(n,Date.now()+10000)
  dlg.close();statusUI()
 }
 $('#tryMotion').onclick=()=>preview([chosen])
 $('#previewAll').onclick=()=>preview(team.map(p=>p.name))
 $('#rules').value=storeData.rules
 $('#rules').oninput=e=>{storeData.rules=e.target.value;persist()}
 $('#brief').oninput=e=>{storeData[chosen]=e.target.value;persist()}
 $('#draft').onclick=()=>{let j=current();if(!j)return;storeData.drafts.unshift({...j,id:crypto.randomUUID(),created:Date.now(),status:'draft'});clearBrief();refresh();$('#feedback').textContent=!storeKey?'Saved for this tab only.':saved?'Saved on this device.':'This browser could not save the draft permanently.'}
 $('#submit').onclick=dispatch
 if(local)$('#setup').innerHTML='<details><summary>Connections and archive</summary><small id="services"></small><small>Run codex or claude in Terminal to sign in. Keys stay in memory until you quit. Tasks and results are saved on this Mac.</small><form id="exaConnect"><input class="wide" required type="password" autocomplete="off" placeholder="Exa API key" aria-label="Exa API key"><button class="wide">Connect Exa</button></form><form id="connect"><input class="wide" required autocomplete="off" placeholder="Devin organization · org-…" aria-label="Organization"><input class="wide" required type="password" autocomplete="off" placeholder="Devin API key" aria-label="API key"><button class="wide">Connect Devin</button></form><form id="watch"><input class="wide" required aria-label="Devin session" placeholder="Devin session URL or ID"><button class="wide">Follow session</button></form><small>Shows new messages from this session. No task will be started.</small><button id="unwatch">Stop following</button><button id="folder" class="wide">Show archive in Finder</button></details>'
 if(local){
 $('#exaConnect').onsubmit=async e=>{
  e.preventDefault();const input=e.target.elements[0],key=input.value.trim();input.value=''
  try{await api('exa',{key});$('#feedback').textContent='Exa key set. It will be checked on your first search.';sync()}catch(e){$('#feedback').textContent=e.message}
 }
 $('#watch').onsubmit=async e=>{
  e.preventDefault()
  try{await api('watch',{id:e.target.elements[0].value.trim()});$('#feedback').textContent='Following new messages in this session.';sync()}catch(e){$('#feedback').textContent=e.message}
 }
 $('#unwatch').onclick=async()=>{try{await api('unwatch',{});liveLines.delete('Devin');sync()}catch(e){$('#feedback').textContent=e.message}}
 $('#connect').onsubmit=async e=>{e.preventDefault();let f=e.target,k=f.elements[1].value;f.elements[1].value='';try{await api('connect',{org:f.elements[0].value.trim(),key:k.trim()});$('#feedback').textContent='Devin connected.';sync()}catch(e){$('#feedback').textContent=e.message}}
 $('#folder').onclick=()=>api('folder',{}).catch(e=>$('#feedback').textContent=e.message)
 }
 choose(chosen);sync()
}
function choose(name){
 showSeat(name)
 if(name!==chosen)$('#study').open=false
 $('#study').hidden=!firstSeat(name)
 $('#deakins').hidden=name!=='Codex'
 $('#extraStudy').hidden=firstSeat(name)
 if(!firstSeat(name)){
  const ref=exaRack.references[name]
  $('#extraStudy p').textContent=ref.question+' '+ref.answer
  $('#extraStudy a').textContent=ref.title+' ↗'
  $('#extraStudy a').href=ref.url
 }
 chosen=name;$('#manualReply')?.restore(name);$('#brief').value=storeData[name]||'';$('#brief').placeholder='What should '+name+' do?';$('#feedback').textContent=''
 if(!local)$('#agentTabs').markSeat(name)
 else for(const tab of $('#agentTabs').children){
  const selected=tab.textContent===name
  tab.classList.toggle('sel',selected);tab.setAttribute('aria-pressed',String(selected))
 }
 refresh()
}
function copyMode(){
 return !local||chosen==='Claude Code'&&!health[chosen]
}
function current(){
 let prompt=$('#brief').value.trim()
 if(!prompt){$('#feedback').textContent='Enter a task first.';$('#brief').focus();return}
 return {agent:chosen,prompt,rules:storeData.rules.trim()}
}
function clearBrief(){storeData[chosen]='';$('#brief').value='';persist()}
async function dispatch(){
 let j=current();if(!j||pending)return
 if(local&&$('#researchFirst').checked){
  if(!health.Exa||!health[chosen]){$('#feedback').textContent='Connect Exa and '+chosen+' first.';return}
  j.research=true
 }
 if(!local&&window.officeAccount)return window.officeAccount.copyBrief(j)
 if(copyMode()){
  const route=!local&&chosen==='Codex'?'Use Night Shift and Exa for this research. Signal a real Codex search with signal_exa_search (start with a short English question), call Exa web_search_exa once, then signal end with a brief English answer and public HTTPS sources or error on failure. Never send secrets to the studio.':''
  const text=[route,j.rules,j.prompt].filter(Boolean).join('\n\n')
  try{
   await navigator.clipboard.writeText(text)
   $('#feedback').textContent='Copied. Paste into '+chosen+' and send to run it.'
  }catch{
   const area=document.createElement('textarea')
   area.readOnly=true;area.value=text;area.setAttribute('aria-label','Task to copy')
   $('#feedback').textContent='Select and copy this task into '+chosen+'.'
   $('#feedback').append(area);area.select()
  }
  return
 }
 if(!confirm((j.research?'Send this task text to Exa and share the returned sources with '+chosen+'? Search charges may apply.\n':'')+'Start this task with '+j.agent+'? It may count toward your usage limit.\n\n'+j.prompt+(j.rules?'\n\nShared instructions\n'+j.rules:'')))return
 pending=true;refresh()
 try{
 await api('start',{...j,id:crypto.randomUUID()});storeData[j.agent]='';persist()
 if($('#brief')&&chosen===j.agent)$('#brief').value=''
 await sync()
 }catch(e){if($('#feedback'))$('#feedback').textContent=e.message}
 finally{pending=false;if($('#jobs'))refresh()}
}
function add(el,tag,txt){let n=document.createElement(tag);n.textContent=txt;el.append(n);return n}
function refresh(){
 const openDrafts=storeData.drafts.filter(item=>item.created>Date.now()-72*3600000)
 if(openDrafts.length!==storeData.drafts.length){storeData.drafts=openDrafts;persist()}
 statusUI()
 let on=live(),run=activeJob(chosen)
 if(local){
  $('#services').textContent=[...names,'Exa'].map(n=>n+' · '+(on&&health[n]?(n==='Exa'?'key set':'ready'):'offline')).join('   /   ')
  $('#unwatch').hidden=!watchId
  $('#researchChoice').title='One Exa API search, then the selected agent receives the sources.'
 }
 if(!local){
  $('#watchWeb').hidden=false
  const note=$('#latestNote'),j=window.studioFindings?.find(j=>j.agent===chosen)||window.studioFinding
  note.hidden=!j||j.agent!==chosen
  if(!note.hidden&&note._job!==j){
   note._job=j;note.replaceChildren()
   const item=document.createElement('details');note.append(item)
   add(item,'summary','Exa · '+statusText[j.status]+' · '+j.prompt.slice(0,65))
   add(item,'p',j.result||j.prompt)
   for(const obj of j.links){
    if(!/^https:\/\//.test(obj.url))continue
    const a=add(item,'a',obj.name+' ↗');a.href=obj.url;a.target='_blank';a.rel='noopener noreferrer'
   }
   item.open=true
  }
 }
 $('#connection').textContent=!local?'Open a shortcut in My tools or pair this desk for live searches.':copyMode()?'Copy the brief to run it in Claude Code.':!on?'Local companion offline. Showing the last saved tasks.':!health[chosen]?(chosen==='Devin'?'Connect Devin below.':'Sign in to the Codex CLI to continue.'):run?'Task in progress.':chosen+' is ready.'
 $('#submit').disabled=pending||(!copyMode()&&local&&(!on||!health[chosen]||!!run))
 $('#submit').textContent=copyMode()?'Copy for '+chosen:'Start task'
 if(!local)window.officeAccount?.boardState?.(chosen)
 let box=$('#jobs'),all=[...(window.nightRuns?.history()||[]),...(window.studioFindings||(window.studioFinding?[window.studioFinding]:[])),...jobs,...storeData.drafts],serial=JSON.stringify(all)
 if(box._serial===serial)return
 let open=new Set([...box.querySelectorAll('details[open]')].map(el=>el.id));box.replaceChildren();box._serial=serial
 add(box,'small','Task history and results · '+all.length)
 for(let j of all){
 let item=document.createElement('details');box.append(item);item.id='job-'+j.id;item.open=open.has(item.id)
 add(item,'summary',j.agent+' · '+(statusText[j.status]||j.status)+' — '+j.prompt.slice(0,48))
 add(item,'small',new Date(j.created).toLocaleString('en-GB')+(j.updated?' · Updated '+new Date(j.updated).toLocaleTimeString('en-GB'):''))
 add(item,'pre',j.prompt+(j.rules?'\n\nShared instructions\n'+j.rules:''))
 if(j.events?.length)add(item,'pre',j.events.join('\n'))
 if(j.thread?.length)for(const line of j.thread)add(item,'pre',line.by+' · '+line.text)
  else if(j.result)add(item,'pre',j.result)
 if(j.error)add(item,'small',j.error)
 for(let obj of j.links||[]){
 if(!/^https:\/\//.test(obj.url))continue
 let link=add(item,'a',obj.name);link.href=obj.url;link.target='_blank';link.rel='noopener noreferrer'
 }
 if(j.files?.length){add(item,'pre',j.files.join('\n'));add(item,'button','Open files').onclick=()=>api('folder',{id:j.id}).catch(e=>$('#feedback').textContent=e.message)}
 add(item,'button','Load task').onclick=()=>{choose(j.agent);$('#shared').open=!!j.rules;$('#brief').value=storeData[chosen]=j.prompt;$('#rules').value=storeData.rules=j.rules||'';persist();$('#brief').focus()}
 if(j.status==='draft')add(item,'button','Remove draft').onclick=()=>{storeData.drafts=storeData.drafts.filter(t=>t.id!==j.id);persist();refresh()}
 if(local&&j.agent==='Devin'&&j.remote&&!activeJob('Devin')&&['wait','paused','unknown','done'].includes(j.status)){
 add(item,'button','Refresh status').onclick=()=>api('check',{id:j.id}).then(sync).catch(e=>$('#feedback').textContent=e.message)
 }
 }
}
team.forEach(robot=>agentButton(robot.name).onclick=()=>deskAction(robot.name))
if(local){
 sync();setInterval(sync,700)
 if(location.hash.startsWith('#brief='))try{
 let j=JSON.parse(decodeURIComponent(location.hash.slice(7)));history.replaceState({},'','/')
 if(names.includes(j.agent)&&typeof j.prompt==='string'&&typeof j.rules==='string'){
 storeData.drafts.unshift({id:crypto.randomUUID(),created:Date.now(),agent:j.agent,prompt:j.prompt.slice(0,5000),rules:j.rules.slice(0,2500),status:'draft'});persist();board(j.agent);$('#feedback').textContent='Sent to your Mac. Load the task below to review it.'
 }
 }catch{}
}
resize();tick()
const replayKey=new URLSearchParams(location.search).get('replay')
const liveDeskName=names.find(n=>n.split(' ')[0].toLowerCase()===new URLSearchParams(location.search).get('live'))
const webWatch=!local&&!!liveDeskName
if(new URLSearchParams(location.search).get('notes')==='deakins'){
 focusDesk('Codex')
 board('Codex')
 $('#examples').open=true;$('#deakins').open=true;$('#deakins').scrollIntoView?.({block:'nearest'})
}else if(webWatch)focusDesk(liveDeskName)
else if(replayKey==='deakins')replayVegas()
else if(replayKey)replayWith(names.find(n=>n.split(' ')[0].toLowerCase()===replayKey))
render(0)
