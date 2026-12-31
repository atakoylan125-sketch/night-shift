import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
const make=vm.runInNewContext(readFileSync('public/exa-scene.js','utf8')+'\nexaScene')
const finding={verified:true,title:'The Big Interview · p. 19',url:'https://danratherjournalist.org/'}
const run=(s,begin,finish,kind,meta={})=>{
 const events=[],frames=[]
 const id='test'+begin
 s.receive({tool:'exa',phase:'start',run:id},begin)
 s.receive({tool:'exa',phase:'start',run:id},begin)
 for(let i=0;i<=Math.max(finish+19,27)*24;i++){
  let t=begin+i/24
  if(i===finish*24)s.receive({tool:'exa',phase:kind,run:id,...meta},t)
  const p=s.sample(t)
  if(p.text&&events.at(-1)!==p.text)events.push(p.text)
  if(p.point>0)assert.equal(p.outcome,'verified')
  if(p.active)assert.equal(p.requester,'Codex')
  assert.ok(p.x>=-99.1&&p.x<=-78.79&&p.z>=55&&p.z<=61.56)
  if(p.y<23)assert.ok(p.x-5>-97.4)
  if(p.walk>.98)assert.ok(p.x+6<-68.6)
  if(p.read>.9&&p.active)assert.equal(p.pull,1)
  if(t-begin<finish)assert.equal(p.outcome,null)
  frames.push(p)
 }
 assert.equal(s.active,false)
 assert.equal(frames.at(-1).close,0)
 assert.equal(frames.at(-1).pull,0)
 assert.equal(frames.at(-1).seated,1)
 assert.ok(frames.some(p=>p.open===1))
 return {events,frames}
}
const s=make()
let q=run(s,0,.5,'end')
assert.ok(q.events.includes('Search complete.'))
assert.ok(!q.frames.some(p=>p.point))
q=run(s,30,24,'end',{finding})
assert.ok(q.frames.filter(p=>p.lean>.95&&p.point>.9).length>45)
assert.ok(q.frames.filter(p=>p.read>.9).length>16*24)
assert.ok(q.events.includes(finding.title))
assert.ok(!q.events.includes('Thanks, Exa.'))
for(const [phase,meta,message] of [['end',{empty:true},'Exa · No sources returned'],['error',{},'Exa · Search failed']]){
 q=run(make(),0,3,phase,meta)
 assert.ok(q.events.includes(message))
 assert.ok(!q.frames.some(p=>p.walk>0||p.point))
}
q=run(make(),0,0,'end',{finding:{...finding,verified:false}})
assert.ok(q.events.includes('Search complete.'))
let pair=make()
for(const run of ['a','b'])for(const phase of ['start','end'])pair.receive({tool:'exa',run,phase},0)
let count=0,last=''
for(let i=0;i<1200;i++){let p=pair.sample(i/24);if(p.text==='Search complete.'&&last!==p.text)count++;last=p.text}
assert.equal(count,2)
assert.equal(pair.active,false)
console.log('Passed short, long, verified, unverified, empty, error, repeat and queued scene tests.')

// Expanding the room must translate the entire trip, including the return.
const baseline=make(),extended=make(24)
for(const scene of [baseline,extended])scene.preview(0,finding)
for(let i=0;i<=24*24;i++){
 const a=baseline.sample(i/24),b=extended.sample(i/24)
 assert.ok(Math.abs(b.z-a.z-24)<1e-8)
 assert.equal(a.x,b.x)
 assert.equal(a.lean,b.lean)
}

const agents=['Codex','Claude Code','Devin']
const callers=make(24)
for(const [i,name] of agents.entries()){
 const start=i*32
 callers.preview(start,finding,name)
 const frames=Array.from({length:32*30},(_,j)=>callers.sample(start+j/30))
 assert.equal(frames[0].speaker,name)
 assert.ok(frames.some(p=>p.text==='Thanks, Exa.'&&p.speaker===name))
 assert.ok(frames.filter(p=>p.active).every(p=>p.requester===name))
 const reading=frames.filter(p=>p.point>.95)
 assert.ok(reading.length>=45)
 assert.ok(reading.every(p=>p.swivel===1&&p.lean>.9&&p.x===[-78.8,-40.5,-10.5][i]))
 assert.ok(frames.every(p=>p.lift>=0&&p.lift<=1))
 if(i){
  const crossing=frames.filter(p=>p.walk>0&&p.walk<1)
  assert.ok(crossing.some(p=>p.age<reading[0].age)&&crossing.some(p=>p.age>reading.at(-1).age))
  assert.ok(crossing.every(p=>p.y>=33.99&&p.lift===1&&p.open===1&&p.seated===0))
  assert.ok(reading.every(p=>p.lift===1&&p.y>6&&p.y<8))
  for(const phase of ['empty','error']){
   const fail=make(24)
   fail.receive({tool:'exa',run:name,requester:name,phase:'start'},0)
   fail.receive({tool:'exa',run:name,phase:phase==='error'?'error':'end',empty:true},2)
   for(let n=0;n<550;n++)assert.equal(fail.sample(n/24).lift,0)
   assert.equal(fail.active,false)
  }
 }else assert.ok(frames.every(p=>!p.lift))
 assert.equal(frames.at(-1).x,-99)
 assert.equal(frames.at(-1).active,false)
 assert.equal(frames.at(-1).seated,1)
}
const requests=make(24)
for(const requester of agents)for(const phase of ['start','end'])
 requests.receive({tool:'exa',run:requester,requester,phase},0)
const visited=new Set()
for(let i=0;i<950;i++){
 const p=requests.sample(i/10)
 if(p.lean>.9)visited.add(p.requester)
}
assert.deepEqual([...visited],agents)
console.log('Caller identity, destination, clearances, return and mixed agent queue passed.')
const parallel=make(24)
for(const requester of agents)parallel.receive({tool:'exa',run:requester,requester,phase:'start',monitored:true},0)
for(const requester of agents.slice(1))parallel.receive({tool:'exa',run:requester,phase:'end'},5)
const delivered=new Set()
for(let n=0;n<=1550;n++){
 const p=parallel.sample(n/10)
 if(p.lean>.9)delivered.add(p.requester)
}
assert.deepEqual([...delivered],agents.slice(1))
assert.equal(parallel.sample(156).outcome,null)
assert.equal(parallel.sample(156).requester,agents[0])
parallel.receive({tool:'exa',phase:'end',run:agents[0]},157)
for(let n=1570;n<=1950;n++){
 const p=parallel.sample(n/10)
 if(p.lean>.9)delivered.add(p.requester)
}
assert.equal(delivered.size,3)
assert.equal(parallel.active,false)
console.log('Finished results can fly to both other desks while a slow search stays alive.')

const chat=make(24)
chat.preview(0,finding,'ChatGPT')
const samples=Array.from({length:30*24},(_,i)=>chat.sample(i/24))
assert.ok(samples.some(p=>p.speaker==='ChatGPT'))
assert.ok(samples.filter(p=>p.active).every(p=>p.requester==='ChatGPT'))
assert.ok(samples.some(p=>p.point>.9&&p.x===-78.8))
assert.equal(samples.at(-1).active,false)
