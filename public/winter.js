// A small run of overlapping voxels makes the cables follow the desk in 3D.
function lead(points,c,w=.62){
 for(let j=1;j<points.length;j++){
  let a=points[j-1],b=points[j],n=Math.ceil(Math.hypot(...b.map((v,i)=>v-a[i]))/w)
  for(let i=0;i<=n;i++)B(...a.map((v,k)=>mix(v,b[k],i/n)),w*1.2,w,w*1.2,c)
 }
}
function workstation(){
 // Maple monitor riser with two walnut drawers.
 for(let x of [-40,4])B(x,25,-52,1.8,9,10,'e6d9bf')
 B(-18,33,-52,46,1.7,10,'ffdc9e')
 for(let x of [-29,-7]){B(x,28,-52,20,4.7,9,'814836');B(x,30,-47,4,.7,.5,dark)}
 B(-18,34.7,-52,13,.8,5,'34334a');B(-18,35,-52,3,3,2,ink)
 B(-18,37,-52,45,25,1.8,'15162a')
 B(-18,38.7,-50.95,42.7,22.2,.4,'072036',1)
 // A tiny petrol station at night on the wide display.
 group(-18,-50.65,0,39)
 B(0,0,0,42,6,.2,'0b4448',1);B(0,1,.2,40,1,.1,'11665f',1)
 for(let x of [-14,-4,5,14]){B(x,4,.4,.85,9,.3,'3cbda1',1);B(x,4,.6,1,4,.3,'195859',1)}
 for(let j=0;j<5;j++)B(-13+j*1.4,13+j,.5,11,1.12,.2,'238c87',1)
 B(4,13,.6,27,5,.5,'106975',1);B(4,13,.95,28,1,.35,'6bffcc',1)
 B(5,4,.65,17,7,.3,'17848a',1)
 for(let j=0;j<5;j++)B(-1+j*3,5,.95,2.5,5,.3,j%2?'5ff7ca':'31ceac',1)
 for(let x of [-11,-5,10]){
  B(x,3,1.3,3,5,.5,'0f3642',1);B(x,6,1.68,2,1,.25,'a4ffdb',1)
  B(x,2,.5,1.6,1,.15,'21c2b1',1)
 }
 for(let i=0;i<6;i++)B(-4+i*1.8,.45+.55*i,1.1,3,.32,.2,'2bb395',1)
 for(let i=0;i<4;i++)B(-19,19-i*3,1,.95,1,.4,i===1?'ffb778':'81c6ff',1)
 for(let i=0;i<3;i++)B(19,19-i*3,1,1,1,.4,'62d6ff',1)
 group(0,0);glow(-17,48,-49,21,'2cfec2',.22)
 // Silver laptop with a split chat / miniature office display.
 B(-18,25,-35,27,1,14,'c6c7ce')
 B(-18,25.6,-42,27,17,1.3,'24243b')
 B(-18,26.7,-41.15,25.5,14.8,.36,'192643',1)
 B(-18,40.6,-40.9,3,.8,.24,'202037')
 for(let j=0;j<7;j++){
  B(-29,28+j*1.72,-40.87,.9,.8,.25,'7aa5ce',1)
  B(-23.4+(j%3===0?1:0),28+j*1.72,-40.85,5+j%3,.66,.26,j%3?'a2dbff':'3d8cff',1)
 }
 B(-11.8,27,-40.8,11.8,13.6,.32,'473962',1)
 B(-11.8,28,-40.48,10,6,.35,'ce7652',1)
 B(-11.8,35,-40.45,9,4,.35,'647cc5',1)
 B(-11.8,33,-40.13,7,1,.3,'ffcf7f',1)
 B(-12,29,-40.1,4,3,.4,'912f4e',1);B(-9,31,-40,1.6,2,.3,gold,1)
 B(-12.4,35.7,-40.1,3.4,1.9,.32,'0c3143',1)
 B(-12.4,36,-39.85,2.9,.5,.18,'50deaf',1)
 B(-9.7,34,-39.9,1.5,3,.4,'43765a',1);B(-9.7,36,-39.55,1,.7,.22,light,1)
 B(-13.2,32,-39.68,1.9,2,.4,'252338',1)
 B(-15.6,30,-39.76,1.6,2,.4,'68e3cf',1)
 B(-8.5,29,-39.76,1.2,1.2,.4,'ffbb56',1)
 B(-18,26,-37.6,23,.26,6.3,ink)
 for(let j=0;j<4;j++)for(let i=0;i<13;i++)B(-28.4+i*1.73,26.3,-39.7+j*1.45,1.45,.21,1.2,'47425b')
 B(-18,26,-31.5,10,.11,4.8,'a6adbf')
 B(-27.7,26,-31.5,4,.18,2.2,'147fc0');B(-27.7,26.2,-31.5,2,.15,1,'f2847a')
 B(-8,26,-33,2,.16,1.8,ink);B(-7,26,-30,3,.15,1.6,'435475')
 glow(-15,32,-38,14,'448bff',.21)
 sidecar()
 filmSlate()
 nazarPrint()
 // Lens pencil holder with focus rings, pencil topper and sticky notes.
 for(let [y,w,c] of [[25,6,'282539'],[27,6.6,'131728'],[29,6.4,'383449'],[30.7,7,ink],[32,7.1,'504558'],[32.8,6.2,'1a1930']])
 B(9,y,-46,w,y>32?.3:1.95,w,c)
 for(let i=0;i<5;i++)lead([[7+i,32,-46+i%2],[6+i*1.6,37+i%3*1.4,-46+i%2]],['d39a68',ink,'e55042','416785',gold][i],.84)
 B(12.5,39,-45,2.7,2.4,2.5,'ef933c');B(12.5,41,-45,3,1,3,ink)
 for(let [x,z] of [[-1,-45],[5,-51]]){B(x,25,z,5,.66,4,'c1ce55');B(x,25.7,z,5,.14,4,'e4ef82')}
 lead([[-4,25.2,-37],[2,25.2,-36],[13,25.2,-39],[17,25.2,-37],[14,25.2,-34],[6,25.2,-33],[4,25.2,-37],[11,25.2,-42],[17,25.2,-49]],'332b36')
 lead([[11,25.1,-44],[16,25.1,-36],[21,25.1,-30],[26,25.1,-31],[28,25.1,-35]],'8dae45',.57)
 B(23,25,-36,11,.65,8,'fff0cc');for(let j=0;j<4;j++)B(23,25.7,-38+j,7,.1,.28,'b2adb0')
 B(19,25.8,-36,1,.65,8,'554251')
 B(27,25,-31,5,4.8,5,'e9dfdf');B(27,30,-31,4,2,4,'fff2ea')
 // Articulated lamp, with two rails and visible hinge pins.
 oval(24,25.1,-50,13,9,'342639');B(24,25,-50,10,1.6,7,ink)
 for(let d of [-.9,.9])lead([[24+d,26,-50],[29+d,45,-52],[15+d,53,-51]],'282336',1.18)
 for(let [x,y,z] of [[24,27,-50],[29,45,-52],[15,53,-51]]){
  B(x,y-1.5,z,3.4,3.4,3.4,ink);B(x,y-.65,z+1.9,1.4,1.4,.6,'a6948c')
 }
 B(14,53,-51,3,4,3,ink)
 for(let i=-5;i<=5;i++){
  let w=2*sqrt(32-i*i)
  B(14,58+i,-51,w,1.1,4,'29253a');B(14,58+i,-53.1,w+.6,1.12,.5,'ffe3a0',1)
 }
 B(14,56,-48.8,5,5,.9,'3d3842')
 glow(12,58,-58,19,'ffba53',.42);glow(11,57,-58,10,'ffdc85',.51);glow(19,32,-45,19,'ffbc68',.23)
 plant(-70,31,-58,.78)
}

const fir=['144a43','1b624c','247b59','339263','4eaa71'],berry='d53d49'
const bulbs=[]
function lantern(x,y,z,c,size=1.55){
 B(x,y,z,size,size,size,c,1)
 bulbs.push([x,y+size*.5,z,c,bulbs.length*2.43])
}
function garland(){
 for(let j=0;j<=148;j++){
  let x=-88+j,y=77-6*abs(sin(PI*j/74))
  B(x,y,-56,1.4,.7,.8,ink)
  if(j%2===0)B(x,y-.9-j%3*.58,-56,3.6,3.2,3.5,fir[1+j%4])
  if(j%6===2)lantern(x,y-2.7,-53.9,light)
  if(j%18===5){B(x,y-4,-56,.6,4,.5,gold);B(x,y-7,-56,3.4,3.5,3.4,j%4===1?berry:'ffb335');B(x+.7,y-5,-54.1,1,1,.5,light)}
 }
 // Red knitted stockings on the kitchen shelf.
 for(let z of [-23,-10]){
  B(-94,39,z,2,5,.7,gold);B(-94,32,z,2,8,5,berry)
  B(-94,31,z+1.6,2.3,3.2,8,'c53145');B(-94,31,z+5,2.4,3.2,2,ivory)
  B(-94,38,z,2.7,2.6,6.5,'fff3db');B(-92.9,35,z,.5,1,1,light)
 }
}
function wreath(){
 for(let i=0;i<34;i++){
  let a=i*PI/17,x=78+cos(a)*12,y=55+sin(a)*12
  B(x,y-3,-61,6.7,6.6,4,fir[i%3])
  B(x,y-2+sin(i*1.3),-58.4,4.6,4.2,2,fir[2+i%3])
  if(i%3===0){B(x,y,-56.8,2.6,2.3,2.3,berry);B(x+1.5,y-1,-56,1.6,1.6,1.4,'f4594b')}
  if(i%4===1)lantern(x,y+1,-56,light,1.25)
 }
 for(let s of [-1,1]){
  B(78+s*4,63,-54,6,6,3,'e53538');B(78+s*3,60,-55,2,6,1,'ac2532')
  B(78+s*2.2,49,-59,.6,11,.6,gold);B(78+s*2.2,49,-58,3.5,4,3,'ffc34c')
  B(78+s*2.2,48,-58,4.5,1.5,4.5,'f89b26')
 }
 B(78,63,-52,4,4,3,berry)
}
function present(x,z,w,h,d,c,r){
 B(x,0,z,w,h,d,c);B(x,h-2,z,w+1,2,d+1,c)
 B(x,h,z,2,.38,d+1,r);B(x,h,z,w+1,.35,1.9,r)
 B(x,0,z+d/2,2,h,1.3,r);B(x+w/2,0,z,1.3,h,2,r)
 for(let s of [-1,1])B(x+1.65*s,h+.4,z,2.5,1.7,2.5,r)
}
function festiveTree(){
 const x=94,z=frontZ(42)
 oval(x,.15,z,31,22,'692f38')
 B(x,0,z,10,10,11,wood);B(x,4,z,12,1.8,12,gold)
 // Stagger the boughs and highlight the outer tips on each tier.
 for(let k=0;k<5;k++){
  const y=9+k*9,r=16-2.45*k
  for(let level=0;level<5;level++){
   let radius=r*(1-level*.16)
   let height=y+level*3
   for(let j=-3;j<=3;j++){
    let width=sqrt(1-j*j/13)*radius*1.92
    B(x,height,z+j*radius/3.5,width,3.25,radius/3.4+.25,fir[min(4,k%2+floor(level*.72))])
   }
   for(let i=0;i<14;i++){
    const a=i*PI/7+k+level*.19
    let u=x+cos(a)*radius,v=z+sin(a)*radius
    B(u,height-.4-sin(i*3.7),v,2.7,3.1,2.6,fir[1+(i+level)%4])
   }
  }
  for(let i=0;i<20;i++){
   let a=i*PI/10+k*2.1
   let h=1.8+sin(3*a+k)*1.5
   const u=x+cos(a)*(r+1.5),v=z+sin(a)*(r+1.5)
   if(i%2===0)lantern(u,y+h+1,v,i%6?'ffdf75':'fff6cb',1.45)
   else if(i%4===1){
    let c=[berry,'f9a234','ec243e','9eedf9','ee1c42'][(i+k)%5]
    B(u,y+h-1.1,v,3.5,3.7,3.5,c);B(u+.5,y+h+.6,v+1.6,1.05,1,.4,'fff4ce',1)
    B(u,y+h+2,v,1.3,1,1.3,gold)
   }
  }
 }
 // Golden pixel star.
 let star=['     *     ','    ***    ','    ***    ','***********',' ********* ','  *******  ','  *******  ','  *** ***  ',' **     ** ']
 star.forEach((row,j)=>[...row].forEach((p,i)=>{if(p==='*')B(x+(i-5)*1.28,67-j*1.28,z,1.3,1.32,2.7,j<4?'fff6a8':'ffbd33',1)}))
 glow(x,63,z,16,'ffb821',.72)
 present(83,frontZ(59),11,9,10,'cc3b4a','ffca55');present(97,frontZ(58),9,7,8,'187e79','ffe3aa')
 present(105,frontZ(54),7,5,6,'ffe0ac',berry)
}
function twinkle(t){
 ctx.save();ctx.globalCompositeOperation='screen'
 for(let [x,y,z,c,phase] of bulbs){
  let [a,b,d]=project(x,y,z)
  if(a<0||b<0||a>=W||b>=H||Z[floor(b)*W+floor(a)]>d+2.4)continue
  let v=.5+.5*sin(t*1.6+phase)
  halo(a,b,S*(3.4+v*2.5),c==='ffdf75'?'ff901a':'ffb632',.27+.46*v)
 }
 ctx.restore()
}
function windowSnow(t){
 for(let i=0;i<152;i++){
  const n=i%4,h=31.6+(40-((t*(3.5+1.55*n)+(i*17.132))%40))
  let x=-76+((i*31.379+t*(.6+.14*n)+2*sin(i+t*.75)+3)%124)
  const d=.34+n*.19
  B(x,h,-59.58,d,d,.12,n<2?'b4d8f5':'f2fbff',1)
 }
}
function skySnow(t){
 // Sample the depth buffer so outside flakes cannot fall on furniture.
 ctx.save()
 for(let i=0;i<min(820,W*H/950);i++){
  let n=i%5,s=n===4?2:1
  let x=floor((i*199.93+t*(3+n*1.7)+17*sin(i*.81+t*.57)+W)%W),y=floor((i*87.63+t*(10+n*5.8))%H)
  if(Z[y*W+x]>-9900)continue
  ctx.fillStyle=['#afdafa65','#adc6ea95','#c0d9ffa2','#e6f4ffe0','#e8f7ffee'][n]
  ctx.fillRect(x,y,s,s)
  if(i%41===4){ctx.fillRect(x-1,y,4,1);ctx.fillRect(x,y-1,1,4)}
 }
 ctx.restore()
}

// The film's press still and title card share one texture set.
const nazarStill=new Image(),nazarTitle=new Image()
let nazarPoster
function filmTexture(w,h,paint){
 const surface=document.createElement('canvas')
 surface.width=w;surface.height=h
 const g=surface.getContext('2d')
 g.imageSmoothingQuality='high'
 paint(g)
 return {w,h,pixels:new Uint32Array(g.getImageData(0,0,w,h).data.buffer)}
}
function loadNazar(){
 if(!nazarStill.naturalWidth)return
 nazarPoster=filmTexture(128,200,g=>{
  g.fillStyle='#110d0c';g.fillRect(0,0,128,200)
  g.drawImage(nazarStill,300,0,500,550,0,0,128,141)
  const fade=g.createLinearGradient(0,114,0,141)
  fade.addColorStop(0,'#110d0c00');fade.addColorStop(1,'#110d0c')
  g.fillStyle=fade;g.fillRect(0,114,128,27)
  if(nazarTitle.naturalWidth)g.drawImage(nazarTitle,134,60,1004,502,0,136,128,64)
 })
 dirty=true
}
nazarStill.onload=nazarTitle.onload=loadNazar
nazarStill.src='nazar.jpg'
nazarTitle.src='nazar-title.jpg'

// Map the image to a vertical face in the current group, respecting voxel depth.
function filmFace(tex,x,y,z,w,h){
 if(!tex)return
 const a=cos(rot),b=sin(rot)
 const corner=(i,j)=>project(tx+a*i+b*z,ty+j,tz+a*z-b*i)
 const l=corner(x-w/2,y+h),r=corner(x+w/2,y+h),bottom=corner(x-w/2,y)
 const width=r[0]-l[0],height=bottom[1]-l[1]
 if(width<=0||height<=0)return
 for(let i=max(0,Math.ceil(l[0]-.5));i<min(W,r[0]-.5);i++){
  const u=(i+.5-l[0])/width,top=mix(l[1],r[1],u)
  for(let j=max(0,Math.ceil(top-.5));j<min(H,top+height-.5);j++){
   const v=(j+.5-top)/height,k=j*W+i,d=mix(l[2],r[2],u)+v*(bottom[2]-l[2])
   if(d>Z[k]){
    buf[k]=tex.pixels[floor(v*tex.h)*tex.w+floor(u*tex.w)]
    Z[k]=d
   }
  }
 }
}
function nazarPrint(){
 group(-87.75,-64,0,36.5)
 B(0,0,0,16.4,24.6,1.5,'22172a')
 B(0,.74,.8,15,23.1,.3,'efd0a2')
 B(0,1.18,1,14.2,22.2,.25,'190f20',1)
 filmFace(nazarPoster,0,1.18,1.15,14.2,22.2)
 group(0,0)
}
function sidecar(){
 group(-43.4,-40,.26,25)
 B(0,0,-2,21,1,6,'58423e');B(0,0,0,22,14,1.6,ink)
 B(0,.85,.88,20.7,12.3,.35,'202338',1)
 B(.3,14,0,17,.85,.85,'fff5dd')
 group(0,0)
}
const slateX=-63,slateZ=-49,slateAngle=.39,slateScale=.54
function slateBlock(x,y,z,w,h,d,c,flat){
 const s=slateScale
 B(x*s,y*s,z*s,w*s,h*s,d*s,c,flat)
}
let slateAt=-10
function filmSlate(){
 group(slateX,slateZ,slateAngle,25)
 slateBlock(0,0,-.7,13.5,.8,3,'41313a')
 slateBlock(0,0,0,13.5,9.6,1.1,'211d2b')
 for(let h of [1.1,3,6.8])slateBlock(0,h,.62,12.3,.33,.18,'eee4cb',1)
 for(let x of [-2.2,2.2])slateBlock(x,3,.65,.28,4,.18,'eee4cb',1)
 for(let i=0;i<3;i++){
  slateBlock(-4.4+i*4.4,5.75,.67,2.3,.38,.2,'ddcbb6',1)
  slateBlock(-4.4+i*4.4,3.8,.71,1.2+i*.33,1.15,.2,i===2?'ef916b':'fff4df',1)
 }
 slateBlock(-2.8,1.8,.7,5.7,.45,.2,'b2acab',1)
 for(let i=0;i<4;i++)for(let j=0;j<3;j++)
  slateBlock(-4.9+i*3.43-.42*j,7.35+j*.72,.63,1.75,.76,.22,'fff5dd',1)
 group(0,0)
}
function playback(t){
 const dt=t-slateAt
 const opening=dt<.19?1-(dt/.19)**2:clamp((dt-.42)/.44,0,1)
 group(slateX,slateZ,slateAngle,25)
 const a=.37*opening,co=cos(a),si=sin(a)
 // The striped arm pivots about the single metal rivet.
 for(let j=0;j<32;j++){
  const u=j*.43
  slateBlock(-6.65+u*co,9.78+u*si,0,.5,2.16,1.12,'191927')
  for(let k=0;k<3;k++)if((j+8-k)%8<4)
   slateBlock(-6.65+u*co,9.78+u*si+k*.72,.65,.51,.74,.2,'fff5df',1)
 }
 slateBlock(-6,8.2,1,1.8,3.6,.62,'625766');slateBlock(-6,9.65,1.5,.8,.8,.32,'fff2cd',1)
 tablet.draw(t)
}
