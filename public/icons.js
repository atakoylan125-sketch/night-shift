const $=x=>document.querySelector(x)
const col={k:'#100e23',o:'#f58b37',a:'#ffbc56',y:'#ffda72',r:'#c75434',w:'#fff4d4',p:'#ff9896',P:'#dd557c',t:'#a86c45',b:'#8e91d8',B:'#535483',d:'#33334f',m:'#75e3c2',M:'#269891',s:'#c0cbff',l:'#d5a8ff'}
const pics={
brand:[
'    yy          ','   yyyy       y ','  yy       y    ','      k     k   ','     kakkkkka k ','     approropa  ','    aaoaoaoaooa ','    aoakaaakaaa ','    oaaawpwaaoo ','     owwwwwwwo  ','  kkkrroooorrkkk',' kdddddddddddkok',' kBddddsddddBkok','  kBddsssdddBko ','  kBddddddddBkk ','   kkkkkkkkkkkk '],
moon:['          y','    yy    y','   ywy   yyy','  ywy     y',' ywwy',' ywwy    w',' ywwyy',' ywwwyy     a',' ywwwwwyyyyya','  ywwwwwwwya','   yyyyyyaa','    aaaaa'],
work:['','  kkkkkkkkkkkk',' kssssssssssssk',' kBddddddddddBk',' kBdmmmmdddddBk',' kBddddddl lddBk'.replace(' ',''),' kBdlllmmmmddBk',' kBdmmdddddddBk',' kBddddddddddBk',' kbbbbbbbbbbbbk','  kkkkkbbkkkkk','      kBBk','   kssbbbbbbk',' kbbbbbbbbbbbbk',' kBBBBBBBBBBBBk'],
coffee:['     w   w','    w   w','     w   w','    w   w','  kkkkkkkkkk',' kwwwwwwwwwwk',' kwttttttttwkkk',' kwrrrrrrrrwwwwk',' kwwwwwwwwwpk wk',' kwwwrrrwwwpk wk',' kwwwrorwwwpwwk','  kwwrrrwwpk','  kkwwwwwpkk',' ksssssssssssk','  kBBBBBBBBBk'],
cat:['','  kk        kk',' kakkyyyyyykkak',' kappaoaoaoappa',' kaaoaoaoaooaak',' kaaaaaaoaaaaak','koaaakaaaakaaaok','kraawkwaawkwaark','koaawwwppwwwaaok','ktrawwwoowwwartk',' kwrawwwwwwarwk','  kkoaaaaaookk','    kmmmmmmk','      kyyk','       kk'],
bed:['','            yy','          yyy','   w         y',' kk         kk',' ktkkkkkkkkktk',' ktwwwwwwwwwtk',' ktwwwwwwwwwtk',' ktsbbbbbbbbtk',' ksssssssssssk',' kbbllbblblbbk','ktkkkkkkkkkkktk','ktttttttttttttk','krrrrrrrrrrrrrk','ktk         ktk'],
agents:['       mm','       MM','       BB','    kkkkkkkk','  kssssssssssk',' kswssssssssssk',' ksBkkkkkkkkBsk','bbsdkmmkkmmkdsbb','BBsdkmmkkmmkdsBB',' ksBkkkkkkkkBsk','  kbbbbbbbbbbk','   kkkkkkkkkk','  bbksmmssskbb','  sskbbMMbbkss','    kkkkkkkk'],
}
function icon(c,key){c.width=c.height=16;let g=c.getContext('2d'),a=pics[key];a.forEach((r,y)=>[...r].forEach((v,x)=>{if(col[v]){g.fillStyle=col[v];g.fillRect(x+(key==='moon'?1:0),y+(key==='moon'?2:0),1,1)}}))}
document.querySelectorAll('[data-pic]').forEach(c=>icon(c,c.dataset.pic))
function svg(id,path){$(id).innerHTML='<svg viewBox="0 0 24 24"><path d="'+path+'"/></svg>'}
const rainPath='M6 15a4 4 0 0 1-1-8 6 6 0 0 1 11.6 1A3.6 3.6 0 1 1 18 15 M8 14l-2 5m7-5-3 7m8-7-2 5'
svg('#full','M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5')
svg('#home','M3 11l9-8 9 8m-2-1v10h-5v-6h-4v6H5V10')
const audioIcon=on=>svg('#sound','M4 9h4l5-5v16l-5-5H4Z '+(on?'M16 8q4 4 0 8m3-11q7 7 0 14':'M17 10l5 5m0-5-5 5'))
audioIcon(false)
