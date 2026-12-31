// A tiny, silent timeline. The ambient loop contains only drawn UI and film art.
const tablet=(()=>{
 const w=156,h=92,step=60,count=8
 const sheet=document.createElement('canvas')
 sheet.width=w;sheet.height=step*count+h
 const g=sheet.getContext('2d',{willReadFrequently:true})
 const rect=(x,y,a,b,c)=>{g.fillStyle=c;g.fillRect(x,y,a,b)}
 const dot=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,PI*2);g.fill()}
 const bg='#070b13',white='#f2f6ff',blue='#199df5',gray='#8695a9'
 function drawLoop(){
  rect(0,0,w,sheet.height,bg)
  for(let i=0;i<count;i++){
   const y=i*step,tone=['#faa54a','#7fd6c2','#a59adc','#ed798e'][i%4]
   rect(0,y,w,1,'#2b3544')
   dot(11,y+13,8,tone);dot(11,y+11,3,'#3b273f');rect(6,y+15,10,4,'#3b273f')
   let len=22+(i*11)%20
   rect(24,y+6,len,4,white);dot(29+len,y+8,3,blue)
   rect(36+len,y+7,21+i,2,gray)
   for(let j=0;j<3;j++)rect(142+j*4,y+7,2,2,gray)
   const media=i%3!==1
   for(let j=0;j<(media?3:5);j++)rect(24,y+16+j*6,(media?48:108)-(i*13+j*9)%23,3,j?'#aebace':'#d6deeb')
   if(media){
    const x=79,v=y+14
    if(i%4===0&&nazarStill.naturalWidth)g.drawImage(nazarStill,x,v,71,33)
    else{
     const warm=i%2
     rect(x,v,71,33,warm?'#ad5e72':'#23507b')
     rect(x,v+13,71,14,warm?'#f09c5e':'#4ab2b1')
     dot(x+46,v+13,8,warm?'#ffe397':'#ceffed')
     for(let j=0;j<14;j++){
      const n=(j*17+i*3)%14
      rect(x+j*5,v+15+n,6,18-n,'#151932')
      rect(x+1+j*5,v+17+n,2,2,warm?'#ffbc77':'#80e4df')
     }
    }
   }
   for(let j=0;j<5;j++){
    const x=26+j*28,c=j===2&&i%3===0?'#fc4689':j===1&&i%2?'#26c795':gray
    dot(x,y+53,2.4,c);rect(x+5,y+52,6+i%4,2,c)
   }
  }
  g.drawImage(sheet,0,0,w,h,0,count*step,w,h)
 }
 drawLoop()
 nazarStill.addEventListener('load',drawLoop)
 // The fixed sidebar stays in place while the timeline slides behind it.
 const rail=filmTexture(30,h,c=>{
  c.fillStyle=bg;c.fillRect(0,0,30,h)
  c.fillStyle='#323949';c.fillRect(29,0,1,h)
  c.fillStyle=white
  c.fill(new Path2D('M4 6H11L16 13L22 6H25L17 15L25 26H18L12 18L5 26H2L11 16ZM8 8L19 24H21L10 8Z'),'evenodd')
  c.strokeStyle=white;c.lineWidth=2
  c.stroke(new Path2D('M8 39L14 33L20 39V45H8ZM17 58L21 62M8 69H20V78H8ZM8 69L14 74L20 69'))
  c.beginPath();c.arc(13,55,4.5,0,PI*2);c.stroke()
  c.fillStyle=blue;c.fillRect(7,84,14,5)
 })
 let pos=-1,feed,live=null,last=-1,frame
 const screen=document.createElement('canvas')
 screen.width=192;screen.height=114
 const paint=screen.getContext('2d',{willReadFrequently:true})
 function draw(t){
  group(-43.4,-40,.26,25)
  if(live&&live.readyState>=2){
   if(!frame||t-last>=.125){
    paint.drawImage(live,0,0,192,114)
    frame={w:192,h:114,pixels:new Uint32Array(paint.getImageData(0,0,192,114).data.buffer)}
    last=t
   }
   filmFace(frame,0,.85,1.12,20.7,12.3)
  }else{
   const cycle=t/5,phase=clamp((cycle%1-.54)/.46,0,1)
   const next=round((floor(cycle)+phase*phase*(3-2*phase))*step)% (step*count)
   if(next!==pos){
    pos=next
    feed={w,h,pixels:new Uint32Array(g.getImageData(0,pos,w,h).data.buffer)}
   }
   filmFace(rail,-8.65,.85,1.12,3.4,12.3)
   filmFace(feed,1.7,.85,1.12,17.3,12.3)
  }
  group(0,0)
 }
 // Opt-in local tab mirroring only. No audio, uploads or saved frames.
 function stop(){
  if(!live)return
  live.srcObject?.getTracks().forEach(track=>track.stop())
  live.srcObject=null;live=null;frame=null
  paint.clearRect(0,0,192,114)
  if(dlg.open&&$('#stopMirror'))open()
 }
 window.addEventListener('pagehide',stop)
 function open(){
  if(live){
   panel('iPad · X','work','<p>The iPad is mirroring your tab without sound.</p><button class="primary wide" id="stopMirror">Stop mirroring</button>')
   $('#stopMirror').onclick=()=>{dlg.close();stop()}
   return
  }
  const supported=!!navigator.mediaDevices?.getDisplayMedia
  panel('iPad · X','work','<p>The iPad is showing a sample feed.</p><a href="https://x.com/home" target="_blank" rel="noopener noreferrer">Open X in a new tab</a>'+
   (supported?'<p>Select your X tab to see your feed here. The video stays in this browser. No audio is captured and nothing is recorded.</p><button id="mirror" class="primary wide">Mirror X tab</button><small role="status" id="mirrorStatus"></small>':'<small>This browser doesn’t support tab mirroring.</small>'))
  if(!supported)return
  const button=$('#mirror'),status=$('#mirrorStatus')
  button.onclick=async()=>{
   button.disabled=true
   let stream
   try{
    stream=await navigator.mediaDevices.getDisplayMedia({audio:false,video:{displaySurface:'browser',frameRate:{ideal:8,max:12},width:{ideal:640}},selfBrowserSurface:'exclude',monitorTypeSurfaces:'exclude',surfaceSwitching:'exclude'})
    const track=stream.getVideoTracks()[0]
    if(track.getSettings().displaySurface!=='browser')throw Error('tab')
    const video=document.createElement('video')
    video.muted=true;video.playsInline=true;video.srcObject=stream
    await video.play()
    if(!button.isConnected||!dlg.open||track.readyState!=='live')throw Error('closed')
    live=video
    track.onended=()=>{if(live===video)stop()}
    dlg.close()
   }catch(err){
    stream?.getTracks().forEach(track=>track.stop())
    status.textContent=err.message==='tab'?'Please choose a browser tab.':'Mirroring didn’t start. The sample feed is still playing.'
   }finally{button.disabled=false}
  }
 }
 return {draw,open,get active(){return !!live}}
})()
