// The animation consumes signals only. No lookup, elapsed time or keyword can create a finding.
function exaScene(offset=0){
 const clamp=n=>Math.min(1,Math.max(0,n)),ease=n=>{n=clamp(n);return n*n*(3-2*n)}
 const queue=[]
 let job=null,serial=0
 const home={x:-99,z:55.5+offset},aisle={x:-88.5,z:56.5+offset}
 const stops={
  ChatGPT:{x:-78.8,z:61.55+offset,travel:0},
  Codex:{x:-78.8,z:61.55+offset,travel:0},
  'Claude Code':{x:-40.5,z:65.6+offset,travel:1.65},
  Devin:{x:-10.5,z:65.6+offset,travel:2.45}
 }
 const result=(j,event)=>{
  if(j.outcome)return
  const f=event.finding
  j.outcome=event.phase==='error'?'error':event.empty===true?'empty':
   f?.verified===true&&typeof f.title==='string'&&f.title.trim()&&/^https:\/\/[^\s]+$/.test(f.url)?'verified':'complete'
  if(j.outcome==='verified')j.finding=f
 }
 function receive(e,t){
  if(e?.tool!=='exa')return
  if(e.phase==='start'){
   const id=e.run||'local-'+(++serial)
   if(job?.id===id||queue.some(j=>j.id===id))return
   const requester=Object.hasOwn(stops,e.requester)?e.requester:'Codex'
   const next={id,requester,query:typeof e.query==='string'?e.query.slice(0,125):'',preview:!!e.preview,start:t,deadline:t+(e.monitored?86400:120)}
   if(job?.preview&&!next.preview)job=next
   else if(job)queue.push(next)
   else job=next
  }else if(e.phase==='cancel'){
   if(job?.id===e.run){
    job=queue.shift()||null
    if(job)job.start=t
   }else{
    const idx=queue.findIndex(q=>q.id===e.run)
    if(idx!==-1)queue.splice(idx,1)
   }
  }else if(e.phase==='end'||e.phase==='error'){
   const j=e.run?[job,...queue].find(q=>q?.id===e.run):queue.at(-1)||job
   if(j)result(j,e)
  }
 }
 function preview(t,finding,requester){
  if(job&&!job.preview)return
  if(job?.preview)job=null
  receive({tool:'exa',phase:'start',preview:true,requester},t)
  if(finding?.recorded){job.finding=finding;job.outcome='sample'}else result(job,{phase:'end',finding})
 }
 function sample(t){
  // A slow search can stay open while another desk has a result to deliver.
  // Switch only at the identical open-book pose, never in mid-flight.
  if(job&&!job.outcome&&t-job.start>=7.75){
   const ready=queue.findIndex(q=>q.outcome)
   if(ready!==-1){
    const waiting=job
    job=queue.splice(ready,1)[0]
    job.start=t-7.76
    queue.unshift(waiting)
   }
  }
  const j=job
  const age=j?t-j.start:0
  if(j&&!j.outcome&&t>=j.deadline)j.outcome='error'
  // An early reply is held until the first open page. Longer searches stay on the page loop.
  if(j?.outcome&&age>=7.75&&j.resolved==null)j.resolved=t
  const post=j?.resolved==null?-1:t-j.resolved
  const share=j?.outcome==='sample'||j?.outcome==='verified'||j?.outcome==='complete'
  const target=stops[j?.requester||'Codex']
  // Keep the same reading time at every desk. Far desks need extra travel both ways.
  const extra=share?target.travel:0
  const returnAt=share?8.7+2*extra:2.65
  if(post>=returnAt+5.8){
   job=queue.shift()||null
   if(job)job.start=t
   return sample(t)
  }
  const back=post>=returnAt
  const u=back?Math.max(0,6.35-(post-returnAt)*1.11):Math.min(age,6.35)
  const a=(l,h)=>ease((u-l)/(h-l)),b=(l,h)=>ease((post-l)/(h-l))
  const close=a(1.42,2.22),push=a(2.25,2.8),land=a(2.8,3.59)
  const drop=clamp((u-2.8)/.79)
  const squat=3.2*(a(3.58,3.73)-a(3.73,4.1))
  const slide=a(2.34,3.52),turn=a(3.68,4.38),pull=a(4.64,5.32),face=a(5.32,6.28)
  const open=a(5.58,6.34),reach=a(4.15,4.74)
  const during=(l,h)=>b(l+extra,h+extra)
  const lean=share?during(1.96,2.89)-during(5.93,6.65):0
  const point=(j?.outcome==='verified'||j?.outcome==='sample')?during(2.74,3.45)-during(5.35,5.89):0
  // Rise above all three antennas before crossing the dividers, then hover by the chair.
  const lift=extra?b(.1,1)-b(returnAt-.96,returnAt-.06):0
  const dock=extra?during(1.53,2.44)-during(6.32,7.23):0
  const returning=extra?during(6.5,7.27)-b(returnAt-1.14,returnAt-.36):0
  const walk=!share?0:extra?b(1,1.53+extra)-b(7.23+extra,returnAt-.96):b(.14,2.38)-b(6.46,8.65)
  const step=extra?0:Math.sin(Math.PI*walk*3.9)*Math.min(1,walk*8,(1-walk)*8)
  const x=home.x+3.7*push+6.8*land+(target.x-aisle.x)*walk
  const z=home.z+slide+(target.z-aisle.z)*walk
  const height=extra?34*lift-(27+.42*Math.sin(3.7*t))*dock:2*ease((walk-.6)/.20)
  const y=29.9+3.6*push+4*drop-37.5*drop*drop+height+Math.abs(step)*.48
  const yaw=1.24+.24*push-(1.48+Math.PI/2)*turn+(Math.PI/2+.68)*face+
    (extra?.79*lift-2.95*returning:.51*walk)
  const look=ease(age/.72)*(1-a(2.18,2.65))
  const read=open*(1-lean)*(1-lift)
  const swivel=ease(age/.7)*(1-ease((age-1.85)/.83))+(share?during(.02,1.5)-during(6.1,7.1):0)
  let text='',speaker='Exa'
  if(j){
   if(age<1.52){speaker=j.requester;text='Exa, can you check something for me?'}
   else if(age<2.9)text='Already on it.'
   else if(age>5.9&&post<0&&(age<8.8||age%13<2.2))text=j.preview?'Checking the interview…':'Checking my sources…'
   else if(post>=0&&post<2.6)text=({complete:'Search complete.',verified:'I found it.',error:'I couldn’t complete the search.',empty:'I couldn’t verify that.'})[j.outcome]
   else if(share&&post>=2.8+extra&&post<5.8+extra&&j.outcome==='verified')text='Here. This is the part you wanted.'
   else if(share&&post>=5.97+extra&&post<7.54+extra){speaker=j.requester;text='Thanks, Exa.'}
  }
  if(j?.preview&&j.finding?.question){
   if(age<1.52)text=j.finding.question
   else if(age>5.9&&post<0)text=j.finding.check||'Checking the references…'
   else if(post>=0&&post<2.6)text='Found it!'
   else if(point>0||post>=2.8+extra&&post<5.8+extra)text=j.finding.answer
  }
  if(j&&!j.preview){
   // Only actual provider data and explicit state labels belong in live bubbles.
   speaker='Exa'
   text=''
   if(age<3.5&&j.query){speaker=j.requester;text=j.query}
   else if(!j.outcome)text='Exa · Searching…'
   else if(j.outcome==='error')text='Exa · Search failed'
   else if(j.outcome==='empty')text='Exa · No sources returned'
   else if(j.finding?.answer&&post>=2.5+extra&&post<7.8+extra){
    speaker=j.requester
    text=j.finding.answer.length>144?j.finding.answer.slice(0,140)+'…':j.finding.answer
   }
   else if(j.finding&&(!share||post<5.8+extra))text=j.finding.title.slice(0,98)
   else if(post<1.4)text='Search complete.'
  }
  return {x,y,z,yaw,step,age,u,post,close,push,drop,squat,slide,turn,reach,pull,face,open,look,read,walk,point,lean,swivel,lift,
   seated:1-a(2.46,3.25),lit:!!j&&u>1&&!(post>=0&&!share),back,active:!!j,preview:!!j?.preview,
   speaker,text,requester:j?.requester,outcome:post>=0?j.outcome:null,finding:post>=0?j.finding:null}
 }
 return {receive,sample,preview,get active(){return !!job}}
}
