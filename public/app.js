const ata={x:-18,z:-2,a:.5,path:[],mode:'work'},cat={x:13,z:21,a:.45,path:[]},codex={x:-60,z:frontZ(58),rest:1,name:'Codex',color:'8ee7dd',led:'70ffd9'},claude={x:-25,z:frontZ(58),rest:1,name:'Claude Code',color:'f39970',led:'ffb48a'},devin={x:5,z:frontZ(58),rest:1,name:'Devin',color:'bb9aef',led:'ffb1ff'}
const team=[codex,claude,devin],catBedX=32
let visits=0,manual=false,keys={},love=0,nextCat=9,time=0,prev=0,until=0,speaker=null,snow=true,rain=false,sound=false,ac,amb,ambientGain,noise,tip=$('#tip'),bubble=$('#bubble'),dlg=$('dialog'),content=$('#content'),drag=null
const obstacles=[[-110,-76,-68,68],[-72,38,-68,-23],[-32,-4,-33,-6],[32,53,-68,-31],[48,110,-68,15],[66,110,frontZ(10),frontZ(66)],[-102,26,frontZ(22),frontZ(69)],[20,80,frontZ(40),frontZ(69)]]
function free(x,z){return abs(x)<=101&&z>=-60&&z<=frontZ(60)&&!obstacles.some(([l,r,b,f])=>x>=l&&x<=r&&z>=b&&z<=f)}
function pathfind(p,X,Y){
 let queue=[[p.x,p.z,null]],seen=new Set(),best=queue[0],dist=Infinity
 for(let i=0;i<queue.length;i++){
 let v=queue[i],[x,y]=v,d=(x-X)**2+(y-Y)**2
 if(d<dist){best=v;dist=d}if(d<=8)break
 for(let [dx,dy] of [[4,0],[-4,0],[0,-4],[0,4],[4,4],[4,-4],[-4,4],[-4,-4]]){
 let u=x+dx,w=y+dy,id=round(u*10)*10000+round(w*10)
 if(!seen.has(id)&&free(u,w)&&free(x,w)&&free(u,y)){seen.add(id);queue.push([u,w,v])}
 }
 }
 let a=[]
 while(best[2]){a.unshift(best.slice(0,2));best=best[2]}
 if(!a.length)a.push([p.x,p.z]);return a
}
// A single mug follows Ata independently of his current walking or sitting pose.
const coffee={place:'machine',placedAt:-10,returnToDesk:false,readyAt:0}
function go(x,z,action='idle'){
 // Let a quick Coffee → Work sequence finish at the machine first.
 if(action==='work'&&ata.after==='coffee'&&ata.path.length){
  coffee.returnToDesk=true
  return
 }
 coffee.returnToDesk=false
 ata.mode='idle';ata.path=pathfind(ata,x,z);ata.after=action;until=0
}
function follow(p,dt,speed){
 if(!p.path.length)return
 let [x,z]=p.path[0],dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz),step=dt*speed
 if(d>.01)p.a=Math.atan2(dx,dz)
 if(d<=step){p.x=x;p.z=z;p.path.shift()}else{p.x+=dx/d*step;p.z+=dz/d*step}
 if(p.path.length)return
 if(p===ata){
 p.mode=p.after
 if(p.mode==='work'){
  if(coffee.place==='hand'){coffee.place='desk';coffee.placedAt=time}
  deskThought()
 }
 if(p.mode==='bed'){
  if(coffee.place==='hand')coffee.place='machine'
  say('I’ll just rest my eyes for a bit…')
 }
 if(p.mode==='coffee'){
  coffee.place='hand';coffee.readyAt=time+.85
  p.a=.85;coffeeThought();fx(.3,640,.16)
 }
 }else{
 p.a=cam
 if(p.napping){p.napping=false;p.nap=true;p.x=catBedX;p.z=frontZ(55)}
 if(p.called){love=time+5;say('Prrrr…',cat);p.called=false;fx(.6,110,.18)}
 nextCat=time+6+Math.random()*9
 }
}
function wakeCat(){
 if(cat.nap){cat.nap=false;cat.x=catBedX;cat.z=frontZ(34)}
 cat.napping=false
}
function callCat(){
 wakeCat()
 let x=ata.mode==='bed'?52:ata.x,z=ata.mode==='bed'?18:ata.z+10
 cat.path=pathfind(cat,x+12,z+2);cat.called=true;say('Come here, Panter!')
}
function say(s,p=ata,d=2.8){bubble.textContent=s;speaker=p;until=time+d}
const deskLines=[
 'Let’s see how that shot turned out…',
 'Is the render done yet?',
 'One more look at that last shot.',
 'Does the face match this time?',
 'What if I hold that look a beat longer?',
 'Maybe the camera should stay still here.',
 'I’ll try a different opening frame.',
 'Can I pick up where the last frame left off?',
 'Please let the hands look right this time.',
 'Let’s see it in a wide shot.',
 'Does the lip sync feel right?',
 'Could I shoot this in one take?',
 'Maybe one more take…',
 'How do I get that same light in the next shot?',
 'Hang on. Let’s watch it on mute.',
 'Do those eyelines match?',
 'I’ll trim the prompt a little.',
 'How many credits have I got left?',
 'What if we see the reaction before the line?',
 'Which take would you pick, Panter?',
 'Was the performance better in the last one?',
 'Let’s put the camera outside the door.',
 'Did the background stay put this time?',
 'Just need to save those last two seconds.'
]
const coffeeLines=[
 'Ahh… it’s so warm in here.',
 'I love wrapping both hands around this mug.',
 'One sip and my shoulders finally drop.',
 'The whole place smells like coffee. Good to be home.',
 'I’ll stay here a minute. It’s still piping hot.',
 'That smell takes me back to Sunday mornings.',
 'Ah, my hands are warm again.',
 'Got the brew just right this time.',
 'One more sip by the window.',
 'A little steam on my cheeks… perfect.',
 'Something about the smell of coffee puts me at ease.',
 'I’m taking my time with this cup.',
 'Coffee tastes better in this light.',
 'My favorite mug. My favorite corner.',
 'All I need now is a blanket.',
 ()=>snow?'Snow outside, a warm cup in my hands…':rain?'Rain on the window, coffee in the air.':'I’ll take my coffee over to the window.'
]
// Keep each corner's shuffle independent, including across reloads.
function thoughtCycle(key,lines){
 let left=[],last=-1
 try{
  const saved=JSON.parse(localStorage.getItem(key))
  const valid=n=>Number.isInteger(n)&&n>=0&&n<lines.length
  if(valid(saved?.last)&&Array.isArray(saved.left)&&saved.left.every(valid)
     &&new Set([...saved.left,saved.last]).size===saved.left.length+1){
   left=saved.left;last=saved.last
  }
 }catch{}
 return ()=>{
  if(!left.length){
   left=lines.map((_,i)=>i)
   for(let i=left.length-1;i>0;i--){
    const j=floor(Math.random()*(i+1))
    ;[left[i],left[j]]=[left[j],left[i]]
   }
   const first=last<0?left.indexOf(0):left[0]===last&&left.length>1?1:0
   ;[left[0],left[first]]=[left[first],left[0]]
  }
  last=left.shift()
  try{localStorage.setItem(key,JSON.stringify({last,left}))}catch{}
  const line=lines[last]
  say(typeof line==='function'?line():line,ata,4)
 }
}
const deskThought=thoughtCycle('gece-desk-lines-v1',deskLines)
const coffeeThought=thoughtCycle('gece-coffee-lines-v2',coffeeLines)
if(ata.mode==='work')deskThought()
function pin(el,x,y){el.style.display='block';el.style.left=clamp(x,el.offsetWidth/2+6,innerWidth-el.offsetWidth/2-6)+'px';el.style.top=clamp(y,65,innerHeight-50)+'px'}
function update(dt){
 let x=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),y=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0)
 manual=!!(x||y)
 if(manual){
 coffee.returnToDesk=false
 ata.mode='idle';ata.path=[];let v=dt*48/Math.hypot(x,y),dx=(cs*x+sn*y)*v,dz=(cs*y-sn*x)*v
 if(free(ata.x+dx,ata.z))ata.x+=dx
 if(free(ata.x,ata.z+dz))ata.z+=dz
 ata.a=Math.atan2(dx,dz)
 }else{
  if(coffee.returnToDesk&&ata.mode==='coffee'&&time>=coffee.readyAt)go(-18,-3,'work')
  follow(ata,dt,60)
 }
 follow(cat,dt,37)
 if(!cat.path.length&&time>nextCat){
 let spots=[[-53,12],[65,26],[-30,10],[14,-9],[31,frontZ(38)],[40,frontZ(33)],[-47,-11],[15,13]],s=spots[floor(Math.random()*spots.length)]
 wakeCat()
 if(++visits%4===0){cat.napping=true;s=[catBedX,frontZ(34)]}
 cat.path=pathfind(cat,...s)
 }

}
function render(now){
 requestAnimationFrame(render)
 if(now-prev<32&&!dirty)return
 let dt=min(.07,(now-prev)/1000);prev=now;time+=dt
 if(dirty)prepare()
 update(dt);buf.set(base);Z.set(depth)
 exaRack.tick(time);exaRack.render(time);playback(time);human(time);catModel(time);team.forEach((p,i)=>bot(time,p,i,dt))
 renderCoffee(time)
 if(snow)windowSnow(time)
 if(rain)for(let i=0;i<120;i++){let t=(time*37+i*14.13)%38;B(-73+(i*41.1)%117-t*.04,70-t,-60.1,.27,1.8,.1,'adc1eb',1)}
 if(ata.path.length&&ata.after==='idle'){let [x,z]=ata.path.at(-1);oval(x,.75,z,5,5,mint)}
 drawRoom();coffeeSteam(time);if(snow)skySnow(time);twinkle(time);team.forEach((p,i)=>sleepMarks(time,p,i));placeLabels()
 if(rain){ctx.fillStyle='#abbfee55';for(let i=0;i<220;i++){
 let x=floor((i*197.51+W-time*21%W)%W),y=floor((i*399.93+time*230)%H)
 if(Z[y*W+x]<-999)ctx.fillRect(x,y,1,5)}}
 if(ata.mode==='bed'){ctx.fillStyle='#19154145';ctx.fillRect(0,0,W,H);let [x,y]=project(78,44,-42);ctx.font='bold 13px monospace';ctx.fillStyle='#fff2c4';ctx.fillText('z Z',x,y+sin(time*2)*3)}
 if(time<until){
 let p=speaker,[u,v]=p===ata&&p.mode==='bed'?project(78,48,-42):p===ata&&p.mode==='work'?project(-18,49,-22):project(p.x,p===ata?45:p===cat?35:29,p.z)
 pin(bubble,u*innerWidth/W,v*canvas.clientHeight/H)
 }else bubble.style.display='none'
}
const hitList=()=>[
 [-97.6,19,frontZ(56.5),10,13,'exa',exaRack.label()],
 [exaRack.pose.x,exaRack.pose.y+11,exaRack.pose.z,8,11,'exa',exaRack.label()],
 [slateX,25+7*slateScale,slateZ,5,5,'slate','Clapperboard'],
 [-43.1,32,-39,10.7,7.4,'tablet',tablet.active?'iPad · X tab':'iPad · X feed'],
 [cat.x,11,cat.z,12,14,'cat','Call Panter'],
 ...team.map(p=>{const pos=p;return [pos.x,15,pos.z,13,14,p.name,callerView?'Replay with '+p.name:p.name+' · Open tasks']}),
 ...team.map(p=>[p.x,20,frontZ(39),14,14,p.name,callerView?'Replay with '+p.name:p.name+' · Open tasks']),[-18,28,-31,39,21,'work','Work desk'],[-91,27,-3,17,18,'coffee','Make coffee'],[79,15,-24,29,19,'bed','Rest'],[53,26,frontZ(57),10,8,'sound','Ambient sound']]
function pick(x,y){
 for(let [u,h,v,a,b,k,n] of hitList()){let [i,j]=project(u,h,v);if(((x-i)/(a*S))**2+((y-j)/(b*S))**2<1)return [k,n]}
}
const point=e=>[e.clientX*W/innerWidth,e.clientY*H/canvas.clientHeight]
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,a:cam,b:el,p:px,q:py,pan:e.shiftKey||e.button===2||zoom>1.15&&e.pointerType==='touch'};tip.style.display='none'}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointermove=e=>{
 if(!drag){let h=pick(...point(e));canvas.style.cursor=h?'pointer':'grab';if(h){tip.textContent=h[1];pin(tip,e.clientX,e.clientY-15)}else tip.style.display='none';return}
 let dx=e.clientX-drag.x,dy=e.clientY-drag.y
 if(abs(dx)+abs(dy)<5&&!drag.moved)return
 drag.moved=true;canvas.style.cursor='grabbing'
 if(drag.pan){px=clamp(drag.p-dx*W/innerWidth/S,-108-roomMidZ,108+roomMidZ);py=clamp(drag.q-dy*H/canvas.clientHeight/S,-92,62)}
 else{cam=clamp(drag.a-dx*.005,.035,1.48);el=clamp(drag.b+dy*.004,.2,1.19)}
 dirty=true
}
canvas.onpointerup=e=>{
 if(drag&&!drag.moved){let pt=point(e),h=pick(...pt),[x,z]=ground(...pt)
 if(callerView&&!names.includes(h?.[0]))endChoice()
 else if(h)action(h[0]);else if(abs(x)<110&&z>-68&&z<frontZ(68))go(x,z)}
 drag=null;canvas.style.cursor='grab'
}
canvas.onpointercancel=()=>drag=null
canvas.onpointerleave=()=>tip.style.display='none'
function magnify(v){zoom=clamp(zoom*v,.72,2.8);if(zoom<=1)px=py=0;dirty=true}
canvas.onwheel=e=>{e.preventDefault();magnify(Math.exp(-e.deltaY*.0012))}
$('#plus').onclick=()=>magnify(1.22);$('#minus').onclick=()=>magnify(1/1.22)
$('#home').onclick=()=>{endChoice(false);zoom=1;cam=.53;el=.452;px=py=0;dirty=true}
function shelfView(){
 endChoice(false)
 cam=.55;el=.45
 zoom=min(2.25,innerWidth/innerHeight<.9?1.65:2.25)
 px=-73*cos(cam)-(50+roomMidZ)*sin(cam)
 py=(-73*sin(cam)+(50+roomMidZ)*cos(cam))*sin(el)+16*cos(el)
 dirty=true
}
function deskView(){
 endChoice(false)
 cam=.34;el=.57;zoom=2.68
 px=-17*cos(cam)+(42+roomMidZ)*sin(cam)
 py=(-17*sin(cam)-(42+roomMidZ)*cos(cam))*sin(el)-3*cos(el)
 dirty=true
}
if(['desk','masa'].includes(new URLSearchParams(location.search).get('view')))deskView()
onkeydown=e=>{if(dlg.open||e.target.matches?.('input,textarea'))return;let k=e.key.toLowerCase()
 if(callerView&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
  if(k==='escape'){e.preventDefault();endChoice();return}
  if(['1','2','3'].includes(k)){e.preventDefault();replayWith(team[Number(k)-1].name);return}
 }
 if(['a','s','d','w','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){e.preventDefault();keys[k]=true}if(k==='r'&&!e.ctrlKey&&!e.metaKey&&!e.altKey)shelfView();if(k==='e'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey)chooseCaller();if(k==='escape')$('#home').click();if(k==='m'&&!e.ctrlKey&&!e.metaKey&&!e.altKey)deskView()}
onkeyup=e=>delete keys[e.key.toLowerCase()]
onblur=()=>{keys={};drag=null}
onresize=resize
// Ambient room tone, rain and short, non-musical mechanical sounds.
function audio(){
 if(ac)return ac.resume()
 ac=new AudioContext();noise=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate)
 let a=noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
 let n=ac.createBufferSource();n.buffer=noise;n.loop=true;amb=ac.createBiquadFilter();amb.type='lowpass'
 amb.Q.value=.22
 let wind=ac.createBiquadFilter();wind.type='highpass';wind.frequency.value=95
 ambientGain=ac.createGain();ambientGain.gain.value=0
 n.connect(wind).connect(amb).connect(ambientGain).connect(ac.destination);n.start()
}
function mixWeather(){
 if(!ac)return
 amb.frequency.setTargetAtTime(rain?1120:290,ac.currentTime,.38)
 ambientGain.gain.setTargetAtTime(rain?.041:.052,ac.currentTime,.36)
}
function fx(d,f,v){if(!ac||!sound)return
 let s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();b.type='bandpass';b.frequency.value=f;s.buffer=noise;s.connect(b).connect(g).connect(ac.destination)
 g.gain.value=.0001;g.gain.linearRampToValueAtTime(v,ac.currentTime+min(.028,d*.12));g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+d);s.start(0,Math.random());s.stop(ac.currentTime+d)
}
setInterval(()=>{if(!sound)return
 if(ata.mode==='work'&&Math.random()<.62)fx(.045,700+Math.random()*1050,.065)
 if(rain&&Math.random()<.38)fx(.29,620+Math.random()*880,.008)
 if(manual||ata.path.length)fx(.085,290,.1)
},150)
$('#sound').onclick=()=>{try{sound=!sound;if(sound){audio();mixWeather()}else ac.suspend();audioIcon(sound);$('#sound').setAttribute('aria-pressed',sound)}catch{sound=false;say('Audio is unavailable in this browser.')}}
function weatherIcon(){
 const label=snow?'Snow · Switch to rain':rain?'Rain · Clear the sky':'Let it snow'
 const b=$('#rain')
 b.title=label;b.setAttribute('aria-label',label);b.setAttribute('aria-pressed',rain||snow)
 svg('#rain',snow?'M12 2v20M3.34 7l17.32 10M3.34 17L20.66 7M9 4l3 3 3-3M9 20l3-3 3 3M3.6 10.5l4-1.1-1.1-4M17.5 18.6l-1.1-4 4-1.1M6.5 18.6l1.1-4-4-1.1M20.4 10.5l-4-1.1 1.1-4':rain?rainPath:'M6 18a5 5 0 0 1 0-10 6 6 0 0 1 11-1 5.5 5.5 0 0 1 1 11Z')
}
weatherIcon()
$('#rain').onclick=()=>{
 [snow,rain]=[!rain&&!snow,snow];weatherIcon();if(amb)mixWeather()
}
$('#full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{say('Full screen is unavailable in this browser.')}}
let saved=true
function panel(label,pic,html){
 endChoice()
 keys={};tip.style.display='none';icon($('#head canvas'),pic);$('h2').textContent=label;content.innerHTML=html
 if(!dlg.open)dlg.showModal()
}
$('#close').onclick=()=>dlg.close()
dlg.onclick=e=>{if(e.target===dlg){let r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close()}}
const clock=new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit'})
function tick(){
 $('time').textContent=clock.format(new Date())
}
function action(k){
 if(k==='exa')return chooseCaller()
 if(names.includes(k))return deskAction(k)
 endChoice()
 if(k==='tablet')tablet.open()
 if(k==='slate'&&time-slateAt>.88){
  slateAt=time
  if(sound)setTimeout(()=>fx(.075,1600,.075),190)
 }
 if(k==='work'&&ata.mode!=='work')go(-18,-3,'work')
 if(k==='coffee')go(-72,-3,'coffee')
 if(k==='cat')callCat()
 if(k==='bed'){if(ata.mode==='bed')go(60,26);else go(60,19,'bed')}
 if(k==='agents')board(k)
 if(k==='sound')$('#sound').click()
}
for(let [key,label] of Object.entries({work:'Work',coffee:'Coffee',cat:'Panter',bed:'Rest',agents:'Agents'})){
 let b=document.createElement('button');b.innerHTML='<canvas></canvas>'+label;icon(b.firstChild,key);b.id='btn-'+key;b.onclick=()=>action(key);$('nav').append(b)
}
$('#help').onclick=()=>panel('Studio controls','brand','<p>Click the floor to walk, or use WASD or the arrow keys. Pick Coffee, then Work to take your mug back to your desk.</p><p>Drag to rotate. Zoom with the wheel or the + and − buttons. Hold Shift and drag to pan, or drag with one finger when zoomed in.</p><p>Press M for your desk or R for the bookshelf. Click Exa or press E, then tap a robot or its name to replay a film research question. You can also press 1, 2 or 3. Tap Exa again or press Esc to cancel. Replays use a saved source and never run a new search.</p><p>Click the iPad to mirror an X tab without sound. Press Esc or the home button to reset the camera. Use the weather button to cycle through snow, rain and clear skies. Open the music menu to pause, skip or change the volume.</p><p>Select ChatGPT, Codex, Claude Code or Devin in Connections to draft a task or preview an animation. Drafts stay in this browser.</p><a class="dataLink" href="privacy.html">Privacy &amp; data</a>')
setInterval(()=>{tick();for(let k of ['work','coffee','bed'])$('#btn-'+k).classList.toggle('on',ata.mode===k);$('#btn-bed').lastChild.nodeValue=ata.mode==='bed'?'Wake up':'Rest'},400)

