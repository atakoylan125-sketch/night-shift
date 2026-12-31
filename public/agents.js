// Connected desks stay awake. A separate status marks actual work.
const local=location.origin==='http://127.0.0.1:48764'
const names=['Codex','Claude Code','Devin','ChatGPT']
const firstSeat=name=>name==='ChatGPT'||name==='Codex'
const agentButton=name=>document.getElementById(firstSeat(name)?'Codex':name.replaceAll(' ',''))
const agentByName=name=>firstSeat(name)?codex:team.find(p=>p.name===name)
function showSeat(name){
 if(!firstSeat(name)||codex.name===name)return
 codex.name=name
 const tag=agentButton(name)
 tag.textContent=name
 tag.setAttribute('aria-label',callerView?'Replay a search with '+name:name)
 tag.classList.toggle('chat-seat',name==='ChatGPT')
 codex.color=name==='ChatGPT'?'a8ccff':'8ee7dd'
 codex.led=name==='ChatGPT'?'91bcff':'70ffd9'
}

let chosen='Codex',jobs=[],notice=null
const boot=Date.now()
function add(el,tag,txt){let n=document.createElement(tag);n.textContent=txt;el.append(n);return n}
function newestLine(){
 if(notice&&Date.now()-notice.at<6500)return notice
 return window.toolShelf?.note()
}
const activeJob=name=>jobs.find(j=>j.agent===name&&j.active)
const previewing=()=>false,cliActivity=()=>false,awaiting=()=>false
let chatState='off',chatSeen=0,lastReplyAt=0,replyEndedUntil=0
function chatStatus(){return Date.now()-chatSeen<=12000?chatState:'off'}
function chatActivity(){return chatStatus()==='busy'}
const busy=name=>!!activeJob(name)||!!window.studioFindings?.some(j=>j.agent===name&&j.status==='running')||exaRack.pose.requester===name||(name==='Codex'&&chatActivity())
const beacon=add(document.body,'button','')
beacon.id='activity';beacon.hidden=true;beacon.setAttribute('aria-live','polite')
beacon.onclick=()=>window.openResult?.()
function statusUI(){
 const live=jobs.filter(j=>j.active)
 const item=live[0]||jobs[0]
 const status=item?item.label+' · '+item.phase+(live.length>1?'  +'+(live.length-1):''):exaRack.pose.preview?'Saved scene':window.exaStatusLabel?.()||''
 if(beacon.textContent!==status)beacon.textContent=status
 beacon.hidden=!status
 beacon.classList.toggle('working',live.length>0||!item&&names.some(busy))
 beacon.classList.toggle('failed',!!item?.error)
}
document.addEventListener('gece:chat',e=>{
 if(!['ready','busy','off'].includes(e.detail))return
 if(e.detail==='ready'&&chatActivity())replyEndedUntil=Date.now()+3500
 if(e.detail!=='ready')replyEndedUntil=0
 chatState=e.detail;chatSeen=Date.now()
 if(e.detail==='busy'){lastReplyAt=chatSeen;}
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
  const ready=!!window.deskReady?.(id)
  el.classList.toggle('online',ready&&!busy(id))
  el.classList.toggle('busy',busy(id));el.classList.toggle('waiting',id==='Codex'&&awaiting())
  el.title=callerView?'Replay with '+id:el.textContent+' · '+(previewing(id)?'Preview':id==='Codex'&&awaiting()?'Waiting for approval':busy(id)?'Working':ready?'Connected · Ready':'Sleeping')
  if(el.hidden)continue
  const width=el.offsetWidth,xx=clamp(x*innerWidth/W,width/2+3,innerWidth-width/2-3)
  let yy=y*canvas.clientHeight/H+2
  for(const prev of placed)if(abs(xx-prev.x)<(width+prev.width)/2+3&&abs(yy-prev.y)<prev.height+2)yy=prev.y+prev.height+2
  el.style.left=xx+'px';el.style.top=yy+'px'
  placed.push({x:xx,y:yy,width,height:el.offsetHeight})
 }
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

const callerView=null
function endChoice(){}
function chooseCaller(){window.openTask?.(chosen,true)}
function deskAction(name){if(jobs.some(j=>j.agent===name))window.openResult?.(name);else board(name)}
function board(name){window.openTask?.(names.includes(name)?name:chosen)}
team.forEach(robot=>agentButton(robot.name).onclick=()=>deskAction(robot.name))
resize();tick()
const replayKey=new URLSearchParams(location.search).get('replay')
if(replayKey==='deakins')replayVegas()
else if(replayKey)replayWith(names.find(n=>n.split(' ')[0].toLowerCase()===replayKey))
render(0)
