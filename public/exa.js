// The research specialist, two physical books and one persistent reading nook.
const exaRack=(()=>{
 // Measure deliveries in real seconds, independently of the capped room physics step.
 const now=()=>performance.now()/1000
 const flow=exaScene(frontExtension),button=$('#exa')
 const source={verified:true,title:'The Big Interview · Page 19',url:'https://danratherjournalist.org/sites/default/files/documents/2015%20325%20Quentin%20Tarantino%2011%2024.pdf#page=19'}
 const blue='1b20ec',edge='454bff',navy='101958',glove='fffbef'
 let p=flow.sample(0),mark,smallMark,top=[-99,48,frontZ(55)]
 const logo=new Image()
 logo.onload=()=>{mark=filmTexture(200,200,g=>g.drawImage(logo,0,0,200,200));smallMark=filmTexture(15,15,g=>g.drawImage(logo,0,0,15,15))}
 logo.src='exa-mark.webp'
 const references={
  Codex:source, ChatGPT:source,
  'Claude Code':{verified:true,title:'AP · Christopher Nolan on Dunkirk',url:'https://apnews.com/movies-general-news-f6d116000c6b4f26ade6a09771dbfdac',question:'What’s ticking in Nolan’s Dunkirk score?',answer:'Nolan recorded his own watch for Zimmer.'},
  Devin:{verified:true,title:'British Cinematographer · Gone Girl',url:'https://britishcinematographer.co.uk/jeff-cronenweth-asc-gone-girl%E2%80%A8/',question:'How did Fincher light the mall in Gone Girl?',answer:'Flashlights and hidden tungsten bulbs.'}
 }
 function toggle(requester,note){flow.preview(now(),note||references[requester]||source,requester)}
 button.onclick=()=>chooseCaller()
 document.addEventListener('gece:tool',e=>flow.receive(e.detail,now()))
 function shelf(){
  // The archive and its narrow annex span the same front and back edges as the desks.
  group(-103,frontZ(34.5),PI/2)
  B(0,.1,-4.4,15.5,28,1.6,'4b2836')
  for(const side of [-1,1]){
   B(side*7.1,0,0,1.4,28,10,'914431')
   B(side*7.1,1,5,1.3,26,.7,'d78a4e')
  }
  for(const y of [1,11.5,27])B(0,y,0,15.6,1.5,11,'cb7143')
  B(0,28.5,0,15.7,1,11.4,'f4af6a')
  B(0,26.6,4.9,12.6,.45,.8,'ffe797',1)
  for(const [i,color] of ['38695e','d69c52','b94738','f1c58b','52618b'].entries()){
   const h=[10,8,11,9,10][i],x=(i-2)*2.35
   B(x,13,1,2.2,h,7.4,color)
   B(x,13+h-2,4.75,2.1,.6,.25,ivory)
  }
  B(0,2.5,.65,11.8,7,8,'53757a')
  B(0,5,4.8,6,2.7,.4,'442636')
  B(0,5.5,5.1,4.8,1.7,.25,'ffe0a4')
  B(0,4,5,3.3,.5,.5,gold)
  plant(0,29.5,-.6,.67,ivory)
  group(-103,frontZ(55),PI/2)
  B(0,.1,-4.4,23,28,1.6,'4b2836')
  for(const side of [-1,1]){
   B(side*11.25,0,0,1.65,28,10,'914431')
   B(side*11.25,1,5,1.55,26,.7,'d78a4e')
  }
  for(const y of [1,11.5,27])B(0,y,0,24.5,1.5,11,'cb7143')
  B(0,28.5,0,25.3,1,11.4,'f4af6a')
  B(0,26.6,4.9,20.8,.45,.8,'ffe797',1)
  // Filing boxes, brass pulls and staggered tabs below the book ledge.
  for(let i=0;i<3;i++){
   const x=-6.9+6.9*i,c=['42676c','995045','c07b38'][i]
   B(x,2.5,.5,6.4,7,8,c);B(x-1,9.5,1,3.8,1.1,6,shade(c,1.3))
   B(x,5,4.65,4.5,2.8,.5,'442636')
   B(x,5.5,5,3.5,1.8,.25,'f2c18c')
   B(x,4.1,5,2.6,.55,.6,'f6ab50')
  }
  for(const [x,w,h,c] of [[-9,2.3,11,'c84b35'],[-6.8,1.7,9,'f7a637'],[-5,1.5,10,'37827e'],[5.4,2.2,10,'d29660'],[7.8,2,11,'7b4154'],[9.5,1.2,9,'d58241']]){
   B(x,13,1,w,h,7,c)
   for(const a of [1,h-2])B(x,13+a,4.6,w,.6,.32,'ffdc96')
  }
  group(0,0)
  // Move the plant and the two stacked volumes onto a short return of the wall shelf.
  B(-102,53,29,12,1.6,20,'da9058')
  for(let j=0;j<2;j++){
   B(-101,54.6+2*j,24,8,1.9,7,j?'3a7873':'b94e33')
   B(-96.95,55+2*j,24,.3,1,5,ivory)
  }
  plant(-101,54.6,33,.65,ivory)
  // Brass task light, set back from the edge so the antenna stays clear.
  group(0,frontExtension)
  B(-104,28.5,64,4,.8,4,'77422d')
  B(-104,29.3,64,.8,7,.8,'d6964b')
  B(-104,35,64,6,2,5,'e1933f')
  B(-104,37,64,4,1.5,3.8,'ffbc5a')
  B(-104,34.7,64,5.8,.55,4.9,'ffeb98',1)
  group(0,0)
  glow(-102,34,frontZ(64),10,'ffc069',.38)
  glow(-96,23,frontZ(55),12,'ffba59',.26)
 }
 function book(x,y,z,yaw){
  group(x,z,yaw,y)
  B(0,.44,0,9.3,11,2.2,'ffe1a4')
  for(const side of [-1,1]){
   B(0,0,side*1.23,10,12,.52,'304fd4')
   B(0,.85,side*1.55,8.4,.36,.2,'91caff',1)
   B(0,10.8,side*1.55,8.4,.36,.2,'91caff',1)
   // A small, legible pixel wordmark on both covers.
   const glyph=['11101010010','10001010101','11100100111','10001010101','11101010101']
   for(let i=0;i<5;i++)for(let j=0;j<11;j++)if(glyph[i][j]==='1')
    B((j-5)*.78*side,7.65-i*.99,side*1.58,.78,1,.26,'fff7db',1)
  }
  B(-4.7,0,0,1,12,3.2,'253297')
  for(const h of [1,9.7])B(-4.7,h,0,1.1,.7,3.32,'ffbf53')
  B(2.8,11.9,0,1.55,1,1,'ffb73e')
  group(0,0)
 }
 // A hinged volume. Every leaf and strip of print uses the room depth buffer.
 function pages(x,y,z,yaw,k,amount,flip,personal,point){
  const a=cos(yaw),b=sin(yaw)
  function vertex(X,Y,Z){
   return project(x+k*(X*a+Z*b),y+k*(Y-Z*.27),z+k*(Z*a-X*b))
  }
  function leaf(angle,side,width,bookmark,turning){
   const c=cos(angle),s=sin(angle)
   function sheet(u,v,w,h,height,color){
    const corner=(i,j)=>vertex(side*i*c,i*s+height,j)
    quad([corner(u,v),corner(u+w,v),corner(u+w,v+h),corner(u,v+h)],rgb(color))
   }
   if(!turning){
    for(let i=0;i<4;i++)sheet(0,-4.4,width+.48,9.12,-.92+i*.32,personal?'994128':'171de4')
    sheet(0,-4.3,width+.34,8.9,-.14,personal?'d57536':'5059ff')
    for(let i=0;i<4;i++)sheet(.06,-4.05,width,8.22-i*.05,i*.23,i%2?'e2a45b':'ffc378')
   }
   sheet(.04,-4,width,8,1,side===-1?'ffe3a8':'fff2d6')
   for(let j=0;j<5;j++){
    const row=j*1.24-2.9
    if(j===2&&side===-1&&point)sheet(.4,row-.3,width-.9,1.23,1.03,'e37522')
    sheet(.83,row,width-(j===4?3:1.65),.32,1.08,j===0?'9f573a':'b88558')
   }
   if(bookmark)sheet(1.15,2.3,.9,2.85,1.14,'d85537')
  }
  group(x,z,yaw,y)
  B(0,-k*.6,0,1*k,1.5*k,8.8*k,personal?'ab5329':'2929bf')
  group(0,0)
  for(const side of [-1,1])leaf(.16+(1-amount)*1.36,side,6.1,side===-1,false)
  if(flip>0&&flip<1)leaf(.18+2.7*flip,1,5.92,false,true)
 }
 function position(x,y,z,angle,l,h,d){
  return [x+cos(angle)*l+sin(angle)*d,y+h,z+cos(angle)*d-sin(angle)*l]
 }
 function link(u,v,w,c){
  const n=max(1,Math.ceil(Math.hypot(...u.map((q,i)=>q-v[i]))/(w*.45)))
  for(let i=0;i<=n;i++)B(mix(u[0],v[0],i/n),mix(u[1],v[1],i/n)-w/2,mix(u[2],v[2],i/n),w,w,w,c)
 }
 function head(t,h,angle,lookDown,tilt){
  const [x,y,z]=h
  group(x,z,angle,y)
  B(0,.25,0,9.45,6.72,8,blue,1)
  B(0,0,0,8.55,.45,7.3,'131694')
  B(0,6.96,0,8.8,.37,7.56,edge,1)
  B(0,.89,4.02,8.2,5.35,.55,'0c1642',1)
  B(0,1.28,4.34,7.68,4.62,.34,'080f2e',1)
  const blink=(t+1)%4.6<.145
  for(const i of [-1,1]){
   B(i*1.9+tilt,3.02-lookDown*.57+(blink?.5:0),4.61,1.5,blink?.42:2.1,.24,'ffffff',1)
   B(i*1.89+tilt,2.78-lookDown*.57,4.6,1.6,.26,.19,'8dd8ff',1)
  }
  B(0,7.31,0,2,.45,1.9,'888aff')
  B(0,7.7,0,.7,2.22,.7,'a8c3eb')
  const light=p.lit?blend('27aaff','b4ffff',.48+.46*sin(t*3.7)):'91dfff'
  B(0,9.79,0,1.76,1.6,1.76,light,1)
  if(p.lit)B(0,10,.06,2.25,.74,2.25,'278cff',1)
  // Square UVs, sampled from the original logo. Choose the visible cheek, including on turns.
  for(const side of [-1,1]){
   const pt=position(x,y,z,angle,side*4.735,.25,0)
   group(pt[0],pt[2],angle+side*PI/2,pt[1])
   filmFace(S<3.4?smallMark:mark,0,0,.03,6.7,6.7)
  }
  group(0,0)
  top=[x,y+11.55,z]
 }
 function render(t){
  const {x,y,z,yaw,seated,step,squat,close,reach,pull,open,read,point,walk,look,slide}=p
  const sit=seated,hop=sin(PI*p.drop)
  const hip=6.08-3.82*sit-squat*.65+hop
  const chest=hip+2.12
  const downLook=clamp(sit*(1-look)*(1-close)+read+point,0,1)
  const local=(l,h,d)=>position(x,y,z,yaw,l,h,d)
  const pageCycle=t%5.9,readCycle=p.age%2.68
  const glance=!p.active&&t%9.2>7?sin((t%9.2-7)*PI/2.2):0
  const flip=readCycle<.68&&read>.94&&p.age>7?readCycle/.68:0
  const headAngle=yaw-.07*sit+.18*glance+.23*look+.08*sin(t*2.15)*read+.085*point
  if(slide>.12)shadow(x,z,5.3,4.5)
  group(x,z,yaw,y)
  B(0,hip-1,0,5.28,2.24,4.35,navy)
  B(0,hip,0,6,4.36,4.46,blue)
  B(0,chest-.2,2.27,3.1,1.43,.38,navy)
  B(.12,chest+.2,2.51,1.68,.52,.25,'83f8ff',1)
  B(0,chest+2.02,0,2.3,.98,2,ink)
  for(const i of [-1,1]){
   const swing=sin(t*2.85+i*1.36)*sit*.83*(1-close)
   const stride=step*i*2.15,raise=max(0,i*step)*1.56+hop*.83
   const bootY=mix(raise,-4.85+swing*.38,sit)
   const bootZ=mix(.14+stride,5.5+swing,sit)
   const knee=[i*1.7,mix(3.95+raise-squat*.51,hip-.45,sit),mix(.43+stride*.62+squat*.45,4.8,sit)]
   link([i*1.68,hip,0],knee,1.86,edge)
   link(knee,[i*1.7,bootY+1.33,bootZ],1.77,blue)
   B(i*1.7,bootY,bootZ+.3,2.67,1.91,3.12,'17152e')
   if(p.lift>0){
    const h=(2.65+.55*sin(26*t+i))*p.lift
    B(i*1.7,bootY-h,bootZ+.3,1.65,h,1.65,'418aff',1)
    B(i*1.7,bootY-h*.62,bootZ+.3,1.9,h*.62,1.9,'a3f9ff',1)
    const trail=(t*3.8+(i+1)*.24)%1
    if(p.lift>.6)B(i*1.7,bootY-h-trail*2,bootZ+.3,.7*(1-trail),.7,.7,'74e3ff',1)
   }
  }
  group(0,0)
  const headPos=local(0,hip+4.63-downLook*.41+glance*.28+.09*sin(t*3),downLook*.43)
  head(t,headPos,headAngle,downLook-glance,read*sin(4*t)*.44+look*.52)
  // Exa keeps the pocket book on the top while the archive volume is out.
  const setDown=clamp((close-.39)/.61,0,1),fold=clamp(close/.54,0,1)
  const small=[mix(-94.1,-100.4,setDown*setDown)+sin(PI*setDown)*2.58,mix(34.2,29.31,setDown)+sin(PI*setDown)*1.24,frontZ(mix(57.3,47.9,1-(1-setDown)**2))]
  if(fold<1)pages(...small,1.16,.64,1-fold,pageCycle<.71&&!p.active?pageCycle/.71:0,true,false)
  else{
   group(small[0],small[2],1.16* (1-setDown),small[1])
   B(0,-.86,0,4.83,.42,6.12,'b44527')
   B(0,-.44,0,4.51,1.04,5.83,'ffdb98')
   B(0,.56,0,4.83,.38,6.12,'b44527')
   B(1,.97,0,.48,.09,6.2,'f7b449');group(0,0)
  }
  const dist=6.56+.11*walk
  const held=local(0,9.43-walk*.93,dist)
  const spread=clamp(open*1.5-.5,0,1)
  const volume=[mix(-97.6,held[0],pull),mix(13,held[1]-4,pull),mix(frontZ(56.5),held[2],pull)]
  if(open<=.3334)book(...volume,yaw+PI+(1-pull)*(-yaw-PI/2))
  else pages(...held,yaw,1,spread,flip,false,point>.45)
  for(const i of [-1,1]){
   const shoulder=local(i*3.42,chest+.5,0)
   let hand=local(i*4.16,hip-.12,1.8+hop*2)
   const move=(to,f)=>{hand=hand.map((v,j)=>mix(v,to[j],f))}
   move(position(...small,1.16,i*3.76,.16,.4),clamp(1-close*.4-setDown*.6,0,1))
   if(i>0)move([small[0]+.55,small[1]+1.3,small[2]],sin(PI*setDown))
   move([-96.8,29.15,frontZ(55.5)-i*4.25],p.push*(1-clamp(p.drop*3.6,0,1)))
   move([volume[0]+sin(yaw)*.36+cos(yaw)*i*5.17,volume[1]+5.5,volume[2]+cos(yaw)*.36-sin(yaw)*i*5.17],reach)
   move(local(i*5.82,10.01-walk*.93,dist+.36),spread)
   if(i<0){
    move(local(-4.1+sin(t*3)*.59,13.28,dist+.07),point)
    move(local(3.42,12.51,dist),sin(flip*PI)*.67)
   }
   const elbow=local(i*4.41,hip+.18+reach*.78+(i<0?point*4.1:0),1.85+reach*1.22)
   group(0,0)
   link(shoulder,elbow,2.08,blue)
   link(elbow,hand,1.61,edge)
   B(hand[0],hand[1]-1,hand[2],1.97,2.01,2.09,glove)
   if(i<0&&point>.35)link(hand,local(-2.43+sin(t*3)*.55,10.16,-.23+dist),1.18,'ffffff')
  }
 }
 function label(){return flow.active?(p.preview?'Replaying the interview':'Exa · Research specialist'):callerView?'Cancel (E)':'Exa · Replay a search (E)'}
 function pinLabel(){
  const [x,y]=project(-101,1,frontZ(67))
  button.style.left=max(38,x*innerWidth/W)+'px'
  button.style.top=(y*canvas.clientHeight/H+3)+'px'
  button.hidden=x<0||x>W||y<0||y>H*.85
  button.disabled=flow.active
  button.title=label();button.setAttribute('aria-label',label())
  button.classList.toggle('in-use',flow.active)
 }
 return {shelf,references,tick(){p=flow.sample(now())},render,toggle,pinLabel,label,
  get pose(){return p},get crown(){return top},get active(){return flow.active}}
})()
