// Seat identifiers stay fixed when a person changes a label or provider.
const local=document.documentElement.dataset.office==='personal' && location.origin==='http://127.0.0.1:48764'
const names=['Codex','Claude Code','Devin']
const agentButton=id=>document.getElementById(id.replaceAll(' ',''))
const agentByName=id=>team.find(p=>p.name===id)
const defaults=Object.fromEntries(names.map((id,i)=>[id,{
 name:['Milo','Nova','Pixel'][i],provider:id,color:'#'+team[i].color,
 role:['Creative Researcher','Shot Designer','Implementation Planner'][i],instructions:'',research:false
}]))
const profiles=structuredClone(defaults)
const displayName=id=>profiles[id]?.name||id
const providerTitle=id=>id==='Codex'?'GPT / Codex':id
function paintPerson(id){
 const p=profiles[id],r=agentByName(id),tag=agentButton(id)
 r.color=p.color.slice(1);r.led=r.color
 tag.textContent=p.name;tag.setAttribute('aria-label',p.name)
 const light=[1,3,5].map(i=>parseInt(p.color.slice(i,i+2),16))
 tag.style.color=light[0]*.21+light[1]*.72+light[2]*.07<124?'#fff0d5':p.color
 tag.style.borderColor=p.color+'88'
 dirty=true
}
names.forEach(paintPerson)
const callerView=null
function endChoice(){}
let chosen='Codex',jobs=[],notice=null
const boot=Date.now()
function add(el,tag,txt,cls=''){let n=document.createElement(tag);if(cls)n.className=cls;n.textContent=txt;el.append(n);return n}
function newestLine(){
 if(notice&&Date.now()-notice.at<6500)return notice
 return window.toolShelf?.note()
}
const activeJob=name=>jobs.find(j=>j.agent===name&&j.active)
const previewing=()=>!!exaRack.pose.preview,cliActivity=()=>false,awaiting=()=>false,chatActivity=()=>false,replyEndedUntil=0
const busy=id=>local?activeJob(id)?.phase==='Working…':window.demoPlaying?.()===id
const beacon=add(document.body,'button','')
beacon.id='activity';beacon.hidden=true;beacon.setAttribute('aria-live','polite')
beacon.onclick=()=>window.openResult?.()
function statusUI(){
 const item=jobs.find(j=>j.active)||jobs[0]
 const status=window.demoLabel?.()||(item?(item.only?'Exa':displayName(item.agent))+' · '+(item.active?item.phase:item.error?item.phase:'View Result'):'')
 if(beacon.textContent!==status)beacon.textContent=status
 beacon.hidden=!status
 beacon.classList.toggle('working',!!item?.active||!!window.demoPlaying?.())
 beacon.classList.toggle('failed',!!item?.error)
}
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
 const message=useLine?line.text.slice(0,150):showing?scene.text:''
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
 exaRack.pinLabel()
 window.demoFrame?.()
 codexSpeech()
 const placed=[]
 for(const p of team){
  const id=p.name,pos=p,el=agentButton(id)
  const [x,y]=project(pos.x,1,pos.z+10)
  el.hidden=y>H*.87||x<0||x>W||y<0
  el.classList.toggle('busy',!!busy(id))
  el.title=displayName(id)+' · '+(busy(id)?'Working':local?providerTitle(profiles[id].provider):'Demo')
  if(el.hidden)continue
  const width=el.offsetWidth,xx=clamp(x*innerWidth/W,width/2+3,innerWidth-width/2-3)
  let yy=y*canvas.clientHeight/H+2
  for(const prev of placed)if(abs(xx-prev.x)<(width+prev.width)/2+3&&abs(yy-prev.y)<prev.height+2)yy=prev.y+prev.height+2
  el.style.left=xx+'px';el.style.top=yy+'px'
  placed.push({x:xx,y:yy,width,height:el.offsetHeight})
 }
}

function replayWith(id,sample){
 if(!names.includes(id)||!sample)return
 focusDesk(id)
 exaRack.toggle(id,sample)
}
function focusDesk(name){

 endChoice(false)
 chosen=name
 if(dlg.open)dlg.close()
 // Keep both the caller and the shelf visible even after zooming in on another desk.
 cam=.32;el=.48
 const center=(-110+agentByName(name).x+19)/2,focus=frontZ(52)-roomMidZ
 px=center*cos(cam)-focus*sin(cam)
 py=(center*sin(cam)+focus*cos(cam))*sin(el)+10*cos(el)
 zoom=min(2.18,221/(agentByName(name).x+147),innerWidth/innerHeight<.85?1.15:2.18)
 dirty=true;until=0
}


function chooseCaller(){window.visitExa?.()}
function deskAction(id){window.visitDesk?.(id)}
team.forEach(robot=>agentButton(robot.name).onclick=()=>deskAction(robot.name))
resize();tick();render(0)
