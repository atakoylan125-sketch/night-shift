// Orthographic voxel renderer. Cache the room's color and depth between camera changes.
// Keep the kitchen fixed. The front row sits three floorboards farther out.
const frontExtension=3*8
const frontZ=z=>z+frontExtension
const roomMidZ=frontExtension/2
const canvas=$('#world'),ctx=canvas.getContext('2d',{alpha:false}),bg=document.createElement('canvas'),sky=bg.getContext('2d')
const {sin,cos,min,max,floor,abs,round,PI,sqrt}=Math,clamp=(v,l,h)=>max(l,min(h,v)),mix=(a,b,t)=>a+(b-a)*t
let W,H,S,cx,cy,cs,sn,up,down,img,buf,Z,base,depth,cam=.53,el=.452,zoom=1,px=0,py=0,dirty=true,lights=[],seed=101
function rnd(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
function project(x,y,z){let q=x*sn+z*cs;return [cx+S*(x*cs-z*sn),cy+S*(q*up-y*down),q*down+y*up]}
function ground(x,y){let a=(x-cx)/S,b=(y-cy)/S/up;return [a*cs+b*sn,b*cs-a*sn]}
function rgb(c){return typeof c==='string'?parseInt(c,16):c}
function shade(c,r,g=r,b=r){c=rgb(c);return (clamp((c>>16)*r,0,255)<<16)|(clamp(((c>>8)&255)*g,0,255)<<8)|clamp((c&255)*b,0,255)|0}
function blend(a,b,t){return shade(a,1-t)+shade(b,t)}
function quad(points,c){
 let lo=H,hi=0
 for(let p of points){lo=min(lo,p[1]);hi=max(hi,p[1])}
 lo=max(0,Math.ceil(lo-.5));hi=min(H,Math.ceil(hi-.5))
 let color=0xff000000|(c>>16)|(c&65280)|((c&255)<<16)
 for(let y=lo;y<hi;y++){
 let l=1e7,r=-1e7,n=0,m=0
 for(let j=0;j<4;j++){
 let a=points[j],b=points[(j+1)%4]
 if((a[1]>y+.5)===(b[1]>y+.5))continue
 let t=(y+.5-a[1])/(b[1]-a[1]),x=mix(a[0],b[0],t),z=mix(a[2],b[2],t)
 if(x<l){l=x;n=z}if(x>r){r=x;m=z}
 }
 if(r<=l)continue
 let dz=(m-n)/(r-l),start=max(0,Math.ceil(l-.5)),end=min(W,Math.ceil(r-.5)),z=n+(start+.5-l)*dz
 for(let i=y*W+start,stop=y*W+end;i<stop;i++,z+=dz){if(z>Z[i]-.0001){Z[i]=z;buf[i]=color}}
 }
}
let tx=0,tz=0,rot=0,ty=0
function group(x,z,a=0,y=0){tx=x;tz=z;rot=a;ty=y}
function B(x,y,z,w,h,d,color,flat=0){
 const a=cos(rot),b=sin(rot),xx=tx+a*x+b*z,zz=tz+a*z-b*x
 y+=ty;let o=project(xx,y,zz),c=rgb(color)
 const vx=(a*cs+b*sn)*w*.5,vz=(a*sn-b*cs)*w*.5,wx=(b*cs-a*sn)*d*.5,wz=(b*sn+a*cs)*d*.5
 function p(i,j,k){let l=vz*i+wz*j;return [o[0]+(vx*i+wx*j)*S,o[1]+(l*up-k*h*down)*S,o[2]+l*down+k*h*up]}
 let A=p(-1,-1,1),C=p(1,-1,1),D=p(1,1,1),E=p(-1,1,1)
 quad([A,C,D,E],flat?c:shade(c,1.12,1.07,1.05))
 if(h<.012)return
 if(vz>=0)quad([C,D,p(1,1,0),p(1,-1,0)],flat?c:shade(c,.69,.67,.8))
 else quad([A,E,p(-1,1,0),p(-1,-1,0)],flat?c:shade(c,.87,.83,.92))
 if(wz>=0)quad([E,D,p(1,1,0),p(-1,1,0)],flat?c:shade(c,.95,.89,.95))
 else quad([A,C,p(1,-1,0),p(-1,-1,0)],flat?c:shade(c,.84,.8,.92))
}
function glow(x,y,z,r,c='ff9d32',a=.36){lights.push([x,y,z,r,c,a])}
function halo(x,y,r,c,a){let g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#'+c);g.addColorStop(.35,'#'+c+'65');g.addColorStop(1,'#'+c+'00');ctx.globalAlpha=a;ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)}
function oval(x,y,z,w,d,c){
 for(let j=-4;j<=4;j++)B(x,y,z+d*j/9,w*sqrt(1-j*j/21),.008,d/9+.02,c,1)
}
function resize(){
 W=canvas.width=bg.width=round(innerWidth*clamp(890/innerWidth,.55,1.4));H=canvas.height=bg.height=round(canvas.clientHeight*W/innerWidth)
 img=ctx.createImageData(W,H);buf=new Uint32Array(img.data.buffer);Z=new Float32Array(W*H);backdrop();dirty=true
}
function backdrop(){
 seed=443
 let g=sky.createLinearGradient(0,0,0,H)
 ;['#0e1026','#222045','#403260','#241d40','#101126'].forEach((c,i)=>g.addColorStop(i/4,c));sky.fillStyle=g;sky.fillRect(0,0,W,H)
 for(let i=0;i<260;i++){let x=floor(rnd()*W),y=floor(rnd()*H*.75);sky.fillStyle=['#aaa6fc88','#fdcff5c4','#fff2bf99','#c7c6ff55'][i%4];sky.fillRect(x,y,1,1);if(i%14===0){sky.fillRect(x-2,y,5,1);sky.fillRect(x,y-2,1,5)}}
 for(let j=0;j<3;j++){
 sky.fillStyle=['#392d54','#2c2549','#1c1b37'][j]
 for(let x=0;x<W;){let w=8+floor(rnd()*37),y=floor(H*(.67+j*.075-rnd()*.14));sky.fillRect(x,y,w,H-y);sky.fillRect(x+4,y-4,6,4)
 if(rnd()<.35)sky.fillRect(x+6,y-14,1,14)
 for(let i=x+3;i<x+w-3;i+=5)for(let k=y+5;k<y+H*.14;k+=7)if(rnd()<.18){sky.fillStyle=rnd()<.3?'#ffaf7444':'#b492db24';sky.fillRect(i,k,2,3);sky.fillStyle=['#392d54','#2c2549','#1c1b37'][j]}
 x+=w}
 }
 let v=sky.createLinearGradient(0,H*.48,0,H);v.addColorStop(0,'#12112600');v.addColorStop(1,'#101024');sky.fillStyle=v;sky.fillRect(0,H*.48,W,H*.52)
}
function prepare(){
 sn=sin(cam);cs=cos(cam);up=sin(el);down=cos(el)
 const ww=227*cs+(143+frontExtension)*sn,hh=(227*sn+(143+frontExtension)*cs)*up+96*down
 S=min(W*(innerWidth<700?.97:.91)/ww,H*(innerHeight<550?.77:innerHeight<820?.735:.78)/hh)*zoom
 cx=W*.5+(roomMidZ*sn-px)*S;cy=H*(innerWidth<700?.458:innerHeight<820?.46:.478)+(36*down-roomMidZ*cs*up-py)*S
 ctx.drawImage(bg,0,0);ctx.save();ctx.translate(W*.5-px*S,cy+S*(12+roomMidZ*cs*up));ctx.scale(1,up);halo(0,0,S*165,'080618',.85);ctx.restore();ctx.globalAlpha=1
 buf.set(new Uint32Array(ctx.getImageData(0,0,W,H).data.buffer));Z.fill(-10000);seed=183;lights=[];bulbs.length=0;group(0,0);room()
 for(let spot of [[-18,-19,19,14],[-17,-37,63,22],[-56,-33,18,12],[23,-33,18,12],[catBedX,frontZ(54),13,12],[80,6,32,13],[60,frontZ(55),19,13],[92,frontZ(44),20,18],[-87,-28,14,54],[-84,33,13,21],[-99,frontZ(48),11,33]])shadow(...spot)
 base=buf.slice();depth=Z.slice();dirty=false
}
const ink='21192d',wood='a85a37',honey='dc8951',dark='532f32',gold='f6b84e',ivory='ffdfac',light='fff6bc',mint='63c9b1',green='347865'
function room(){
 B(0,-10,roomMidZ,222,10,138+frontExtension,'442838');B(0,-8,roomMidZ,223,2,139+frontExtension,'77404a');B(0,-2,roomMidZ,224,2,140+frontExtension,'ac603d')
 let decorSeed
 for(let j=0;j<17+frontExtension/8;j++){
 if(j===17)decorSeed=seed
 let z=-64+8*j,x=-110
 while(x<110){let w=min(110-x,(x===-110?12:33)+floor(rnd()*44)),c=shade('c47548',(.87+rnd()*.19)*(1-.18*(j<3)))
 B(x+w/2,-.3,z,w-.4,.31,7.58,c)
 for(let i=0;i<6;i++){let l=w*rnd()*.45;B(x+l/2+rnd()*(w-l),.025,z+rnd()*6-3,l,.005,.24,shade(c,.93+rnd()*.33))}
 x+=w}
 }
 seed=decorSeed??seed
 B(0,0,-69,226,81,5,'482d43');B(-111,0,roomMidZ,5,81,138+frontExtension,'382a45')
 B(0,0,-66.4,219,78,1,'9c5751');B(-108.3,0,roomMidZ,1,78,135+frontExtension,'a86350')
 for(let i=0;i<22;i++){B(-104+i*10,0,-65.7,9.6,32,.6,i%2?'754040':'7c4442')}
 B(0,32,-65,221,2,2,wood);B(0,0,-65,220,5,2,dark);B(-107,0,roomMidZ,2,5,137+frontExtension,dark)
 B(0,79,-69,227,3,6,'b0654b');B(-111,79,roomMidZ,6,3,138+frontExtension,'b0654b')
 for(let x of [-107,109])B(x,0,-65,5,81,5,'713d38')
 B(-110,0,frontZ(67),6,81,5,'814544')
 // Panoramic bay window
 B(-14,28,-64,133,47,3,dark)
 for(let j=0;j<41;j++)B(-14,31+j,-61.98,126,1.05,.3,blend(0xdf90a0,0x1e377c,Math.pow(j/41,.8)),1)
 for(let i=0;i<60;i++)B(rnd()*122-75,47+rnd()*23,-61.6,.52,.6,.1,'fff7c6',1)
 for(let i=0;i<18;i++)B(-68+rnd()*100,47+rnd()*12,-61.55,3+rnd()*10,.4+rnd()*.6,.1,'bc78aa',1)
 for(let i=-5;i<=5;i++){let w=sqrt(29-i*i);B(40-w*.38,60+i,-61.3,w*1.24+(i<0?1:0),1.08,.1,light,1)}
 for(let i=-4;i<=5;i++){let w=sqrt(27-i*i);B(42,60+i,-61.1,w*1.6,1.08,.1,blend(0xdf90a0,0x1e377c,Math.pow((29+i)/41,.8)),1)}
 for(let k=0;k<2;k++)for(let x=-76;x<48;){let w=min(49-x,3+floor(rnd()*6)),h=4+floor(rnd()*(k?9:15)),z=-60.9+k*.5;B(x+w/2,31,z,w,h,.3,k?'303263':'605381',1)
 B(x+w/2,31+h,z,w,.8,.35,'abc6e0',1)
 for(let u=x+1;u<x+w-.4;u+=1.8)for(let j=33;j<30+h;j+=2)if(rnd()<.42)B(u,j,z+.18,.75,1,.05,rnd()<.65?'ffb761':'f88765',1)
 x+=w}
 B(-46,40,-60,5,10,.5,'383569',1);B(-46,49,-60,7,2,.5,'282958',1)
 for(let j=0;j<9;j++)B(-46,51+j,-60,6-.67*j,1,.5,'282958',1)
 for(let j=-2;j<=2;j++)B(-46+j,49,-59.67,.48,1,.1,gold,1)
 for(let x of [-77,-57,-28,3,32,49])B(x,30,-59.2,1.8,43,2,ink)
 for(let y of [30,68,73])B(-14,y,-59,128,1.4,2,ink)
 B(-14,28,-59,134,3,10,honey)
 garland()
 rug();kitchen();desk();bed();decor();booths();festiveTree()
}
// Low, tufted wool. Store the weave in room coordinates so it stays still when the camera moves.
const woolRows=[]
function weaveRug(){
 let thread=72
 const fleck=()=>((thread=Math.imul(thread,1664525)+1013904223>>>0)>>>16)/65536
 for(let z=-29;z<=29;z++){
  const half=round(51*Math.pow(1-Math.pow(abs(z)/29.5,2.7),1/2.7))
  const tufts=[]
  for(let x=-half;x<=half;x++){
   const a=Math.hypot((x+39)*.82,z+24),b=Math.hypot((x-42)*.87,z-22)
   // Deep wine wool, chestnut curves and narrow bands of ochre.
   const base=a<13?0x592f29:a<21?0x9b5130:a<26?0xd79933:a<29?0x572832:
     b<15?0x612d28:b<22?0xcf8b27:b<30?0x90442b:b<33?0x51252c:0x80283b
   const lightness=.92+fleck()*.16+.028*sin(z*2.4)+.023*cos(x*3.1)
   const edge=abs(x)===half||abs(z)===29
   const tone=shade(base,lightness*(edge?.94:1))
   tufts.push({x,y:.62+fleck()*.18,c:0xff000000|(tone>>16)|(tone&65280)|((tone&255)<<16)})
  }
  woolRows.push({z,half,tufts})
 }
}
function rug(){
 if(!woolRows.length)weaveRug()
 const x=12,z=13+roomMidZ
 // Rounded pile, bound edge and a narrow contact shadow.
 for(const row of woolRows){
  B(x,.06,z+row.z+.6,row.half*2+2.8,.08,1.6,'49232a',1)
  B(x,.14,z+row.z,row.half*2+1.5,.44,1.12,'63332a')
 }
 // Project the wool loops onto the top surface in a single depth-tested pass.
 const [u,v,d]=project(x,.72,z)
 const rx=(53*cs+31*sn)*S,ry=(53*sn+31*cs)*S*up
 const left=max(0,floor(u-rx)),right=min(W,Math.ceil(u+rx))
 for(let i=max(0,floor(v-ry));i<min(H,Math.ceil(v+ry));i++){
  const q=(i+.5-v)/(S*up),depthAtRow=d+q*down
  for(let j=left;j<right;j++){
   const w=(j+.5-u)/S,row=woolRows[round(q*cs-w*sn)+29]
   if(!row)continue
   const tuft=row.tufts[round(q*sn+w*cs)+row.half]
   if(!tuft)continue
   const k=i*W+j,h=depthAtRow+(tuft.y-.72)*.25
   if(h>Z[k]){Z[k]=h;buf[k]=tuft.c}
  }
 }
}
function books(x,y,z,n,side=false){
 for(let i=0;i<n;i++){let h=5+4*rnd(),c=['cd5241','edab4c','4a8683','4c4b6d','ffe0a6'][floor(rnd()*5)]
 B(x,y,z,side?5:2,h,side?2:5,c);B(x,y+h-2,z,side?5.2:2.1,.5,side?2.1:5.2,ivory);if(side)z+=2.2;else x+=2.2}
}
function plant(x,y,z,s=1,c='d77549'){
 B(x,y,z,7*s,6*s,7*s,c);B(x,y+5*s,z,8*s,2*s,8*s,c);B(x,y+7*s,z,6*s,.5,6*s,dark)
 for(let i=0;i<11;i++){
 let a=i*2.4,r=1+rnd()*5,h=3+rnd()*8
 for(let j=0;j<4;j++)B(x+cos(a)*r*s*j/3,y+(7+h*j/4)*s,z+sin(a)*r*s*j/3,(j===3?2:3)*s,h*s/3,(j===3?2:3)*s,['296050','4d9654','8bbf4e','70a83e'][i%4])
 }
}
function cup(x,y,z,c='fff3c3'){
 B(x,y,z,3.8,4,3.8,c);B(x,y+4,z,3,.15,3,'502a21');B(x+2.4,y+1,z,1.4,2.6,1,c)
}
// Coordinates sit just clear of the laptop, mouse cable and front edge.
const mugSpot={x:-1,z:-31.75,y:25.35}
function coffeeMug(x,y,z){
 const glaze='9be4d6'
 B(x,y,z,4.6,4.55,4.6,glaze)
 B(x,y+4.5,z,4.8,.45,4.8,'d4f8e8')
 B(x,y+4.95,z,3.85,.06,3.85,'542b21')
 B(x-.65,y+5.01,z-.94,1.55,.03,.39,'bd7952')
 for(const h of [1,3.55])B(x+3.03,y+h,z,1.8,.72,1,glaze)
 B(x+3.68,y+1,z,.72,3,1,glaze)
}
// The cup travels with the right hand, then settles as the arm retracts.
function setDown(t){
 const f=ata.mode==='work'?clamp((t-coffee.placedAt)/.56,0,1):1
 const reach=f*f*(3-2*f)
 return [mugSpot.x-7*(1-reach),mugSpot.y+2.5*(1-reach)+1.35*sin(f*PI),mugSpot.z+2*(1-reach)]
}
function renderCoffee(t){
 group(0,0)
 if(coffee.place==='machine')cup(-87.5,24,-3,'9be4d6')
 if(coffee.place!=='desk')return
 const {x,z}=mugSpot
 oval(x,25.03,z,6.7,6.4,'915439')
 oval(x,25.12,z,6.3,6,'b9774b')
 oval(x,25.31,z,5.15,5.1,'743d32')
 coffeeMug(...setDown(t))
}
function coffeeSteam(t){
 if(coffee.place==='hand')return
 const desk=coffee.place==='desk'
 const [x,y,z]=desk?setDown(t):[-87.5,24,-3]
 ctx.save()
 ctx.fillStyle='#fff6de'
 // Stagger the two wisps and fade individual pixels as they rise.
 for(let j=0;j<2;j++)for(let i=0;i<11;i++){
  const f=(t*(j?.29:.34)+(i+j*.5)/11)%1
  const sway=sin(7*f-2.4*t+j*2)*(.42+f*.6)
  const [u,v,d]=project(x+(j-.5)*1.52+sway,y+(desk?5.15:4.3)+f*9,z+.3*sin(9*f+j))
  if(u<0||u>=W||v<0||v>=H||Z[floor(v)*W+floor(u)]>d)continue
  ctx.globalAlpha=(desk?.52:.43)*sin(PI*f)**.7
  const w=max(1,round(S*(.43+f*.32))),h=max(1,round(S*.82))
  ctx.fillRect(round(u-w/2),round(v-h/2),w,h)
 }
 ctx.restore()
}
function kitchen(){
 // Jade tile and walnut cabinets
 for(let j=0;j<5;j++)for(let i=0;i<14;i++)B(-107,22+j*5,-54+i*5,1,4.8,4.8,shade('59918b',.88+rnd()*.24))
 B(-97,0,-21,22,21,77,'402e3d')
 for(let i=0;i<5;i++){let z=-51+i*15;B(-85.6,2,z,1,18,14.4,'418885');B(-84.7,15,z,1,1.4,6,gold);B(-84.7,10,z,1,1.3,6,'316a69')}
 B(-96,20,-21,25,3,79,'ffcc85')
 for(let y of [43,60]){B(-102,y,-19,13,2,77,honey);B(-96,y-.7,-19,1,1,73,light,1)
 for(let i=-48;i<17;i+=16)glow(-95,y-1,i,15,'ffb446',.32)}
 books(-100,62,-50,8,true);plant(-100,62,8,1.05,ivory);plant(-101,45,-48,.78)
 for(let z of [-31,-23,-15,-7,1,9]){B(-100,45,z,5,6,5,z%3?'ffcf94':'78ab91');B(-100,51,z,5.4,1.6,5.4,dark);B(-97.4,47,z,.2,2,3,ivory)}
 for(let z of [-27,-19,-11,-3])cup(-99,62,z,z%3?ivory:'e06542')
 B(-96,23,-37,15,.6,21,'8a7568');B(-96,23.6,-37,12,.15,18,'393c4e');B(-103,23,-37,1.5,9,1.5,'dec29f');B(-100,31,-37,7,1.6,1.5,'dec29f')
 // Espresso machine
 B(-97,23,-3,13,14,19,'292538');B(-94,33,-3,11,5,19,'bd4d32');B(-91,23,-3,10,1,19,ink)
 for(let z of [-8,0,3])B(-88,35,z,.5,1.6,1.6,z===-8?mint:light,1)
 B(-90,31,-3,3,3,4,'d8a46c');cup(-94,23,11,'ee8551');glow(-86,30,-3,18)
 B(-97,0,31,23,48,23,'325557');B(-84,2,31,4,28,22,'7cd4bf');B(-84,31,31,4,16,22,'8fdfc1')
 for(let y of [19,34])B(-81,y,23,2,9,1.6,ivory)
 for(let [y,z,c] of [[34,35,'fff6ba'],[20,39,'f7ad85'],[16,31,'fff3cc']]){B(-81.8,y,z,.6,6,5,c);B(-81.4,y+5,z,.7,1.5,2,'de5448')}
 plant(-97,48,31,1.1,'ed9351');B(-97,48,41,13,4,6,'eea557')
}
function desk(){
 oval(-16,.06,-41,108,45,'814237')
 for(let x of [-58,23]){B(x,0,-43,15,22,22,dark);for(let j=0;j<3;j++){B(x,2+j*6.4,-31.8,14.6,6,1,honey);B(x,5+j*6.4,-30.9,5,1,1,ink)}}
 B(-17,21,-43,101,3,29,'a25b37');B(-17,23,-43,102,2,30,'edb87e')
 workstation()
 // Chair
 B(-18,1,-21,20,2,3,ink);B(-18,1,-21,3,2,18,ink);B(-18,2,-21,4,10,4,'393148')
 B(-18,11,-21,18,4,16,'273644');B(-18,13,-14,18,14,4,'253248');B(-18,24,-14,16,6,4,'33475a');B(-18,16,-11.8,3,10,.6,'536578')
 for(let x of [-27,-9]){B(x,13,-21,2,8,3,ink);B(x,20,-21,3,2,12,ink)}
}
function bed(){
 B(79,0,-31,48,23,5,dark);B(79,0,-59,51,29,6,wood)
 for(let x=58;x<102;x+=6)B(x,6,-55.7,5.6,22,1,honey)
 B(79,1,-24,48,9,66,wood);B(79,9,-24,48,7,65,'ffe2b1')
 for(let x of [68,90]){B(x,16,-47,20,4,13,'f9cd98');B(x,19,-47,18,2,11,'ffe4af')}
 B(79,11,-14,50,8,47,'236070');B(79,17,-14,49,3,45,'34858a')
 for(let x=59;x<=100;x+=9)B(x,20,-14,1,.1,45,'78b09b')
 for(let i=0;i<6;i++){B(79,20.1,-31+i*7,49,.2,1,'6cafa1');B(104,12,-31+i*7,.3,7,1,'81c0ad')}
 B(79,18,-34,50,4,8,'68b7ac');B(79,18,-2,51,3,13,'b9273c');B(104,9,-2,1,12,13,'922235')
 for(let z of [-7,3])B(79,21,z,51,.4,1.2,'ffdeaa')
 for(let x=59;x<102;x+=8){
  for(let i=-2;i<=2;i++){B(x+i,21,-2+i,1.2,.36,1.2,ivory);B(x+i,21,-2-i,1.2,.36,1.2,ivory)}
  B(x,21,-2,1.2,.4,6,ivory)
 }
 group(0,-7);B(43,0,-48,16,16,17,wood);B(43,15,-48,17,2,18,honey);B(43,6,-39,4,2,1,gold)
 B(43,17,-48,7,2,7,dark);B(43,19,-48,1,8,1,gold);B(43,25,-48,13,6,13,'ffbe4f',1);B(43,31,-48,10,3,10,'ffdf79',1);group(0,0);glow(43,27,-55,24,'ffac33',.65)
 wreath()
}
function decor(){
 group(-32,frontZ(18))
 B(92,0,37,31,22,16,wood);B(92,1,45,29,19,1,dark)
 for(let y of [1,11]){B(92,y,37,31,1.5,17,honey);books(80,y+1.5,43,12)}
 B(92,21,37,33,2,18,honey);plant(100,23,37,.85,ivory)
 B(85,23,39,14,7,8,'372840');B(85,24,43.2,12,5,.6,'c5885d');B(81,25,44,3,3,1,ink);B(89,25,44,3,3,1,ink);B(85,26,44,3,1,.5,mint,1)
 group(0,0)
 exaRack.shelf()
 group(catBedX,frontZ(55))
 B(0,0,0,21,3,20,'623445');B(0,3,0,20,2,19,'eda367')
 for(let x of [-9.5,9.5])B(x,3,0,2,5,20,'c66c48')
 for(let z of [-8,8])B(0,3,z,18,4,3,'bb6645')
 B(0,5,0,16,1,10,'ffcb84')
 group(0,0)
 for(let z of [frontZ(52),frontZ(60)]){B(-106,36,z,2,18,7,ivory);B(-104.7,39,z,.7,14,5,'495269')}
 group(0,0)
 // Hanging plants
 for(let x of [-93,101]){
 B(x,72,-58,12,5,9,wood)
 for(let i=-5;i<=5;i+=2){let h=4+rnd()*19;for(let j=0;j<h;j+=2)B(x+i+sin(j),75-j,-52+i%3,3,3,3,j%6?'347553':'80a942')}
 }
}
function drawRoom(){
 ctx.putImageData(img,0,0);ctx.globalCompositeOperation='screen'
 for(let [x,y,z,r,c,a] of lights){let [u,v]=project(x,y,z);halo(u,v,r*S,c,a)}
 ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1
}
function shadow(x,z,w,d){
 group(0,0)
 // Tint only the floor under the actor, keeping the rug pattern.
 let [u,v,f]=project(x,.72,z),rx=w*S,ry=d*S*up
 for(let i=max(0,floor(v-ry));i<min(H,v+ry);i++)for(let j=max(0,floor(u-rx));j<min(W,u+rx);j++){
 let k=i*W+j,t=1-((i-v)/ry)**2-((j-u)/rx)**2
 if(t>0&&abs(Z[k]-f-(i-v)/S*down/up)<3)buf[k]=0xff000000|shade(buf[k]&16777215,1-t*.32,1-t*.54,1-t*.47)
 }
}
function head(closed){
 let hair='35202b',skin='efab72'
 B(0,0,0,14,12,12,skin);B(0,9,0,16,5,14,hair);B(0,4,-4,16,8,7,hair)
 B(0,13,0,13,2,11,'422630');B(-4,12,5,8,3,5,'482934');B(-6,8,6,4,4,3,hair);B(4,10,6,5,3,3,hair)
 for(let s of [-1,1]){
 B(s*3.5,4,6.1,closed?3:1.8,closed?.6:2.7,.5,ink);B(s*3.6,7.4,6.1,3,.7,.6,hair)
 B(s*7.7,4,0,3,8,7,ink);B(s*9.3,5,0,1,6,5,'505472');B(s*7.5,10,0,1.7,6,3,ink)
 }
 B(0,15.5,0,15,1.5,3,ink);B(0,1.7,6,2.6,.65,.7,'9d5142')
}
const hoodie={body:'192c5c',hood:'304c88',pocket:'233969',sleeve:'263e78'}
function human(t){
 let {x,z,a,mode,path}=ata,walk=path.length||manual,work=mode==='work',holding=coffee.place==='hand'
 if(mode==='bed'){
 group(78,-43,0,21+.35*sin(t*2));head(true);B(0,-2,10,17,4,7,hoodie.body);B(0,-1,17,18,3.5,12,'42989a');group(0,0)
 return
 }
 if(!work)shadow(x,z,13,9)
 let shift=walk?abs(sin(t*10))*1.5:.35*sin(t*2)
 if(work){x=-18;z=-22;a=PI;shift+=4}
 group(x,z,a,.8)
 for(let s of [-1,1]){
 let step=walk?sin(t*10)*s:0
 B(s*3,2+max(0,step*3),work?7:step*3,5,work?11:10,5,'35334f')
 B(s*3,work?-2:max(0,step*3),work?8:step*4+1,5,3,7,'eee0ce')
 if(work)B(s*3,12,4,5,4,10,'3d3957')
 }
 ty+=shift
 B(0,10,0,13,12,10,hoodie.body);B(0,18,-4,14,6,6,hoodie.hood);B(0,12,5,8,4,1,hoodie.pocket)
 for(let s of [-1,1]){
 if(s===-1&&holding){
  const lift=mode==='coffee'?max(0,sin(t*2))*2:0
  B(-7,16,1,4,6,7,hoodie.sleeve)
  B(-7,17+lift*.5,5,4,4+lift*.5,5,hoodie.sleeve)
  B(-7,18+lift,8,3.9,3.6,3.8,'f8b780')
  coffeeMug(-4.7,18.8+lift,10.1)
  continue
 }
 if(work&&s===-1&&coffee.place==='desk'&&t-coffee.placedAt<.9){
  const [mx,my,mz]=setDown(t),back=clamp((t-coffee.placedAt-.56)/.34,0,1)
  const hx=mix(x-mx+3.25,-6.6,back),hy=mix(my-ty+.65,21.8,back),hz=mix(z-mz,12,back)
  B(-7,17,3,4,6,7,hoodie.sleeve)
  for(let j=0;j<7;j++)B(mix(-7,hx,j/7),mix(19,hy,j/7),mix(4,hz,j/7),3.6,3.5,3.6,hoodie.sleeve)
  B(hx,hy,hz,3.6,3.3,3.8,'f8b780')
  continue
 }
 let sw=walk?-sin(t*10)*s*3:0
 if(work){B(s*7,17,3,4,6,7,hoodie.sleeve);B(s*7,21,7.6,4,3,6,hoodie.sleeve);B(s*6.6,21.8+.48*sin(t*14+s),12,4,2.7,5,'f8b780');continue}
 B(s*7,13,sw,4,9,5,hoodie.sleeve)
 B(s*7,11,sw,3.9,4,4,'f8b780')
 }
 ty+=22;head(t%4.7<.15);group(0,0)
}
function catModel(t){
 let {x,z,a,path}=cat,walking=path.length,sit=!walking,y=sit?.4*sin(t*3):abs(sin(t*10))
 if(cat.nap){let white='ffefdb';
 group(x,z,.26,5.7);B(0,0,0,18,6+.5*sin(t*2),11,'ff9a25')
 for(let i=-1;i<=2;i++)B(i*3,4,-1,1.5,2.6,9,'cb5b26')
 B(-6,1,3,10,7,9,'ffa332')
 for(let i of [-1,1]){B(-6+i*3,8,3,3,2,3,'ff9b29');B(-6+i*2.5,4,7.6,2,.65,.4,ink)}
 B(-6,2,7.6,4,2,.5,white);B(3,0,6,11,2.8,3,'ffae30');group(0,0);return
 }
 shadow(x,z,11,7);group(x,z,a,.78)
 let fur='ff9a23',stripe='b95020',white='fff0c2'
 for(let s of [-1,1])for(let l of [-1,1]){
 let d=walking?s*l*sin(t*11):0;B(s*3,max(0,d*2),l*4+d,3,5,3,fur);B(s*3,max(0,d*2),l*4+d+.7,3.2,1.8,3.4,white)}
 B(0,sit?1:3,-1,10,sit?10:7,12,fur);B(0,2,4.4,6,7,2,white)
 for(let i=0;i<3;i++)B(0,sit?8:7,-5+i*3,10.3,sit?3.2:3.2,1.3,stripe)
 for(let i=0;i<9;i++)B(-i*1.05,3+i*(sit?.26:1)+sin(t*3+i*.4)*i*.22,-6-i*.5+sin(i*.6+t*2),2.7,2.6,2.6,i===8?white:i%4<2?fur:stripe)
 ty+=y+(sit?10:7);B(0,0,4,13,9,10,fur);B(0,.4,9,7,3,1.3,white)
 for(let i of [-1,0,1])B(i*3,6,5,1.3,3.2,8.4,stripe)
 for(let s of [-1,1]){
 B(s*4.7,8.5,4,3.7,3.5,4,fur);B(s*5.4,11,4,2,2,3,fur);B(s*4.7,9,6.1,2,2,.4,'f5796c')
 B(s*3.4,3.4,9.1,1.9,t%5<.22||t<love?.6:2.6,.5,ink)
 B(s*5,1.8,9.25,4,.45,.4,white)
 }
 B(0,2.5,9.7,1.8,1.3,.6,'eb7860');B(0,-1,4,10,1.5,8,mint);B(0,-2,8,2,2,2,gold);group(0,0)
 if(t<love){let j=(t%1.6)*5;B(x,25+j,z,5,3,1,'ff4782',1);B(x,24+j,z,3,1,1,'ff4782',1);for(let s of [-1,1])B(x+s*1.6,28+j,z,2,1,1,'ff4782',1)}
}
// Each seat, screen, keyboard and robot share one centerline. The desks face -Z.
function botHead(t,x,headY,headZ,c,signal,r,active){
 // Front visor and rear indicator. No idle yaw or lateral bobbing.
 B(x,headY,headZ,13,9,10,c)
 B(x,headY+1,headZ-5,11,7,1.2,'1c2341')
 for(let side of [-1,1]){
  B(x+side*2.6,headY+3,headZ-5.7,1.9,r>.55||t%4.4<.15?.6:2.8,.5,signal,1)
  B(x+side*6.55,headY+2,headZ,1.2,4.8,4.5,shade(c,.74))
  B(x+side*6.9,headY+3,headZ,1,2.8,2.6,c)
 }
 B(x,headY+2.7,headZ+5,8,3,.7,'29304c')
 for(let i=-1;i<=1;i++)B(x+2.2*i,headY+3.5,headZ+5.45,1.2,1.3,.3,
  active||!i?signal:'454469',1)
 B(x,headY+9,headZ,1,3,1,ink);B(x,headY+12,headZ,2.5,2.5,2.5,signal,1)
}
function bot(t,p,k,dt){
 const {x,z}=p,working=busy(p.name),online=exaRack.pose.requester===p.name,active=working||online,waiting=!k&&awaiting()
 const c=p.color,led=waiting?'ffbf52':p.led
 p.rest=clamp(p.rest+(active||waiting?-4.5:1.5)*dt,0,1)
 const called=exaRack.pose.requester===p.name
 const turn=called?exaRack.pose.swivel:0,lean=called?exaRack.pose.lean:0
 const r=p.rest*p.rest*(3-2*p.rest),breath=sin(t*1.9+2*k)*.38*r
 const headY=16.7-r*1.1+breath-1.83*lean,headZ=z-1.6-r*6.3+turn*1.4+lean*.76,headX=x-1.42*turn-1.84*lean
 const signal=shade(led,1-r*(.5+.12*sin(t*1.9+2*k)))
 // Feet tucked under the desktop, hips fixed to the cushion.
 B(x,9,z,9,5.5,7,c)
 for(let side of [-1,1]){
  B(x+side*2.7,9,z-4,3.4,2,7,'425066')
  B(x+side*2.7,5,z-7,3.4,5,3,c)
  B(x+side*2.7,4,z-8,4,2,4,ink)
 }
 B(x,12,z-1-r*1.9,8,4.7,7,c)
 B(x-lean*1.67,13,z-2-r*3.5+lean,7,3.7,7,c)
 // Forearms span the desk edge. The sleeping head settles on both hands.
 for(let side of [-1,1]){
  const tap=working&&!turn?(1-r)*(.55+.55*sin((working?15:6)*t+side*1.55)*(working?1:.55)):0
  const hand=x+side*(4.1-r*1.2+(active?.65*sin(4*t+side):0))
  B(x+side*5.3,11,z-2,3,4,4,c)
  B(x+side*5.3,13.1,z-5.6,3,2.1,8,'fff0d9')
  B(hand,14+tap,z-10.4+r*1.4,4.4,1.9,3.6,'ffe7c3')
 }
 group(headX,headZ,turn*(k?2.24:2.55)+(k?.25:.08)*lean)
 botHead(t,0,headY,0,c,signal,r,active||waiting)
 group(0,0)
 if(p===claude){
  // Warm white cross on the tangerine antenna.
  B(headX,headY+11.8,headZ,5,1.6,2.7,'ffdbab')
  B(headX,headY+10.2,headZ,1.6,5,2.7,'ffdbab')
 }
 p.crown=[headX,headY+14.5,headZ]
 if(waiting){
  B(x,35,z,2,5,2,'ffc55a',1);B(x,32,z,2,2,2,'ffc55a',1)
 }
 if(active){
  group(0,frontExtension)
  B(x,18,37,20,10,.4,'172b41',1)
  if(!working){
   for(let i=0;i<3;i++)B(x-5+i*4,22+.9*sin(t*2+i),37.6,2,1.6,.6,led,1)
  }else if(p===claude){
   for(let i=-2;i<=2;i++)B(x-6+2*(2-abs(i)),22+i*1.42,37.5,2.15,1.4,.6,led,1)
   if(t%1<.64)B(x+3,19.2,37.5,5,1.35,.6,ivory,1)
  }else if(!k&&(chatActivity()||previewing())&&!cliActivity()&&!activeJob('Codex')){
   for(let j=0;j<3;j++)B(x-4+j*4,22+1.5*max(0,sin(t*5-j*1.5)),37.6,2,2,.6,led,1)
  }else for(let i=0;i<6;i++){
   let w=3+(i*5+floor(t*3))%11
   B(x-8+w/2,19+i*1.45,37.6,w,.7,.5,i%2?led:ivory,1)
  }
  B(x,10.1,52.6,12,1,1,led,1)
  group(0,0)
 }
}
function sleepMarks(t,p,k){
 if(callerView){
  // A tiny golden pixel sparkle, drawn in the same grid as the sleeping marks.
  const [x,y]=project(...p.crown),u=clamp(round(S*.42),1,3)
  const a=round(x),b=round(y-u*(7+1.14*sin(t*3+k)))
  ctx.save()
  for(const layer of [1,0]){
   ctx.fillStyle=layer?'#77372e':'#ffcd68'
   for(let j=-3;j<=3;j++){
    const r=abs(j)===0?3:abs(j)===1?1:0
    ctx.fillRect(a-u*r-layer,b+u*j-layer,(2*r+1)*u+2*layer,u+2*layer)
   }
  }
  ctx.fillStyle='#fffadc';ctx.fillRect(a-u,b-u,u*3,u*3)
  ctx.restore()
  return
 }
 if(p.rest<.6||(!k&&Date.now()<replyEndedUntil)||(!k&&awaiting())||busy(p.name)||exaRack.pose.requester===p.name)return
 const [x,y]=project(...p.crown)
 const unit=clamp(round(S*.41),1,3)
 ctx.save()
 for(let n=0;n<2;n++){
  const phase=t*1.8+k*2
  let a=round(x+unit*(3+n*6+.8*sin(phase))),b=round(y-unit*(8+n*7+sin(phase+n)))
  ctx.globalAlpha=(p.rest-.6)*2.5*(.86+.13*sin(phase+n))
  for(let layer of [1,0]){
   ctx.fillStyle=layer?'#231d39':p===claude?'#ffd5b2':p===devin?'#eedbff':'#c5fff6'
   for(let j=0;j<5;j++){
    const wide=!j||j===4
    ctx.fillRect(a+(wide?0:4-j)*unit-layer,b+j*unit-layer,(wide?5:1)*unit+2*layer,unit+2*layer)
   }
  }
 }
 ctx.restore()
}
function agentChair(x,z,c){
 const trim=shade(c,.72),base='25243e'
 oval(x,2.05,z,19,14,'2f2439')
 B(x,2.5,z,15,1.6,2,base);B(x,2.5,z,2,1.6,13,base)
 for(let s of [-1,1]){
  B(x+7*s,2,z,2,2,2.8,ink);B(x,2,z+6*s,2.8,2,2,ink)
 }
 B(x,3,z,3.5,4,3.5,'54516b')
 B(x,6,z,16,2,13,base);B(x,8,z,15,1,12,trim)
 for(let s of [-1,1]){
  B(x+s*7.6,7,z,1.4,4,3,base);B(x+s*7.6,11,z,2,1.1,9,'494966')
 }
 B(x,7,z+5.8,15,7.5,2.4,base)
 B(x,13.8,z+5.8,13.5,1.6,2.5,trim)
 B(x,9,z+7.1,4,3,.6,'494968')
}
function booths(){
 group(0,frontExtension)
 // Three independent bays. The original wide left bay keeps the shelf aisle clear.
 B(-30,0,47,101,2,41,'3c3044')
 B(-30,2,30,101,19,3,'51354a')
 for(let i=0;i<33;i++)B(-79+i*3,4,31.6,2.3,16,.8,i%3?'714554':'643848')
 B(-30,21,30,102,1.5,4,'d9935c')
 for(let x of [-80,-40,-10,20]){
 const end=x===-80?46.5:58
 B(x,1,(28+end)/2,2,23,end-28,'704655');B(x,24,(28+end)/2,2.7,1,end-27,'ec9760')
 }
 for(const seat of team){
 const {x,led:c}=seat,w=seat===codex?40:30
 agentChair(x,seat.z-frontExtension,c)
 B(x,2,41,w-1,9,15,'543040');B(x,11,42,w,2,20,'d8844c')
 B(x,10,52,w-1,1,1,c,1)
 B(x,13,36,10,1,4,ink);B(x,14,35,2,3,2,ink)
 B(x,17,35,22,12,2,ink);B(x,18,36.3,20,10,.5,'272843',1)
 B(x,22.5,36.7,5,.7,.15,shade(c,.52),1)
 B(x,13,47,15,.6,5,'343049')
 for(let j=0;j<3;j++)for(let i=0;i<9;i++)B(x+(i-4)*1.55,13.6,45.5+j*1.5,1.25,.35,1.2,j===2?c:'9e99af')
 cup(x+w/2-4.3,13,41,c);B(x+10,13,47,2.5,1,4,ivory)
 glow(x,23,frontZ(38),15,c,.14)
 }
 group(0,0)
}
