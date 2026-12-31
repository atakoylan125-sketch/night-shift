// Keep the soundtrack and the room on separate buses. Turning off room sound
// must never suspend the radio. Schedule fades on the audio clock, not the UI.
;(()=>{
const titles=['Window Light','Last Ferry','Between Takes','Streetlights']
const toggle=$('#music'),panel=$('#radio'),play=$('#play'),next=$('#next'),slider=$('#level')
let radio,bus,playing=false,automatic=true,volume=43,queue=[],current=null,waiting=null,loading=false,problem=false,prefer=2
try{
 const prefs=JSON.parse(localStorage.getItem('gece-fm')||'{}')
 automatic=prefs.on!==false
 if(Number.isFinite(prefs.volume))volume=clamp(prefs.volume,0,100)
 if(Number.isInteger(prefs.last))prefer=(prefs.last+1)%titles.length
}catch{}
function remember(){
 try{localStorage.setItem('gece-fm',JSON.stringify({volume,on:automatic,last:current?.i}))}catch{}
}
slider.value=volume
$('#value').textContent=volume+'%'
function updateUI(){
 let on=playing&&!problem
 for(let el of [toggle,panel])el.classList.toggle('playing',on)
 let title=problem?'Try again':current?titles[current.i]:loading?'Loading…':'Night Shift'
 $('#track').textContent=title
 toggle.title='Lo-fi radio · '+title
 play.title=on?'Pause music':'Play music'
 play.setAttribute('aria-label',play.title)
 svg('#play',on?'M9 6v12M15 6v12':'M7 5l11 7-11 7Z')
 next.disabled=loading||!current
}
function draw(){
 if(!queue.length){
  queue=titles.map((_,i)=>i)
  for(let j=queue.length-1;j>0;j--){let k=floor(Math.random()*(j+1));[queue[k],queue[j]]=[queue[j],queue[k]]}
  if(!current){queue.splice(queue.indexOf(prefer),1);queue.unshift(prefer)}
  else if(queue[0]===current.i)queue.push(queue.shift())
 }
 return queue.shift()
}
async function loadTrack(i){
 let r=await fetch('night-'+i+'.mp3',{cache:'force-cache'})
 if(!r.ok)throw Error('audio '+r.status)
 let clip=await radio.decodeAudioData(await r.arrayBuffer())
 // If the tab is frozen or connectivity drops, loop this take with a soft seam.
 const n=round(clip.sampleRate*1.5)
 for(let ch=0;ch<clip.numberOfChannels;ch++){
  let a=clip.getChannelData(ch)
  for(let k=0;k<n;k++){
   let p=a.length-n+k,x=k/n*PI/2
   a[p]=a[p]*cos(x)+a[k]*sin(x)
  }
 }
 return clip
}
function source(i,buffer,start,fade){
 const s=radio.createBufferSource(),gain=radio.createGain()
 s.buffer=buffer;s.loop=true;s.loopStart=1.5;s.loopEnd=buffer.duration
 s.connect(gain).connect(bus)
 gain.gain.value=0
 gain.gain.setValueAtTime(0,start)
 for(let k=1;k<=32;k++)gain.gain.linearRampToValueAtTime(sin(k*PI/64),start+fade*k/32)
 s.start(start)
 return {s,gain,i,start,duration:buffer.duration,fade}
}
function pair(i,buffer,skip=false){
 const t=radio.currentTime
 let fade=skip?1.25:6.5,at=max(t+.08,current.start+current.duration-1.5-fade)
 if(skip)at=t+.03
 const old=current,newSong=source(i,buffer,at,fade)
 const out=old.gain.gain
 if(skip){
  const level=sin(clamp((t-old.start)/old.fade,0,1)*PI/2)
  out.cancelScheduledValues(t);out.setValueAtTime(level,t)
  out.linearRampToValueAtTime(level,at)
  for(let k=1;k<=32;k++)out.linearRampToValueAtTime(level*cos(k*PI/64),at+fade*k/32)
 }else{
  out.setValueAtTime(1,at)
  for(let k=1;k<=32;k++)out.linearRampToValueAtTime(cos(k*PI/64),at+fade*k/32)
 }
 old.s.onended=()=>{
  old.s.disconnect();old.gain.disconnect()
  if(current!==old)return
  current=newSong;waiting=null;remember();updateUI();prefetch()
 }
 old.s.stop(at+fade+.01)
 waiting=newSong
}
let requestedSkip=false
async function prefetch(){
 if(loading||waiting||!current)return
 loading=true
 for(let tries=0;tries<titles.length;tries++){
  let i=draw()
  if(i===current.i)continue
  try{
   const clip=await loadTrack(i)
   pair(i,clip,requestedSkip);requestedSkip=false;loading=false;updateUI();return
  }catch{}
 }
 loading=false;updateUI();setTimeout(prefetch,10000)
}
async function begin(){
 if(loading||current)return
 loading=true;updateUI()
 for(let tries=0;tries<titles.length;tries++){
  let i=draw()
  try{
   let buffer=await loadTrack(i)
   current=source(i,buffer,radio.currentTime+.02,1.4)
   loading=false;remember();updateUI();prefetch();return
  }catch{}
 }
 loading=false;playing=false;problem=true;updateUI()
}
async function start(){
 try{
  if(!radio){radio=new AudioContext();bus=radio.createGain();bus.gain.value=0;bus.connect(radio.destination)}
  playing=true;problem=false;updateUI()
  await radio.resume()
  if(!playing)return
  bus.gain.setTargetAtTime(volume/100,radio.currentTime,.12)
  begin()
 }catch{playing=false;problem=true;updateUI()}
}
function pause(){
 playing=false;bus.gain.setTargetAtTime(0,radio.currentTime,.035)
 setTimeout(()=>{if(!playing)radio.suspend()},180)
 updateUI()
}
play.onclick=()=>{automatic=!playing;if(playing)pause();else start();remember()}
next.onclick=()=>{
 if(!current||loading)return
 if(!playing){automatic=true;start();remember()}
 if(!waiting){requestedSkip=true;prefetch();return}
 if(radio.currentTime>=waiting.start)return
 let {i,s,gain}=waiting;waiting=null
 s.stop();s.disconnect();gain.disconnect()
 pair(i,s.buffer,true);next.disabled=true
}
slider.oninput=()=>{
 volume=Number(slider.value);$('#value').textContent=volume+'%'
 if(playing)bus.gain.setTargetAtTime(volume/100,radio.currentTime,.035)
 remember()
}
function show(visible){panel.hidden=!visible;toggle.setAttribute('aria-expanded',visible)}
toggle.onclick=()=>show(panel.hidden)
document.addEventListener('pointerdown',e=>{if(!panel.contains(e.target)&&!toggle.contains(e.target))show(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape')show(false)})
function unlock(e){
 if(!e.isTrusted||!automatic||playing||panel.contains(e.target))return
 if(e.type==='keydown'&&(e.ctrlKey||e.metaKey||e.altKey))return
 start()
}
document.addEventListener('click',unlock,true)
document.addEventListener('keydown',unlock,true)
document.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')unlock(e)},true)
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&playing&&radio.state!=='running')radio.resume().catch(()=>{})})
updateUI()
})()
