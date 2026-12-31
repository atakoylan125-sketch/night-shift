import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {personalPage} from './companion.mjs'
import {demoService} from './demo-service.mjs'
const src=name=>readFileSync(name,'utf8')
const page=src('worker/studio.html'),names=['Codex','Claude Code','Devin']
const tick=()=>new Promise(r=>setImmediate(r))
function ui(personal,backend,saved=new Map()){
 const nodes={},events=[],requests=[],replays=[]
 function make(tag='div',key){
  const el={tag,textContent:'',children:[],value:'',lastChild:{},style:{},dataset:{},
   append(x){if(typeof x==='string'){this.textContent+=x;return}x.parentNode=this;this.children.push(x)},
   replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v},focus(){ctx.document.activeElement=this},
   click(){assert.ok(!this.disabled);return this.onclick?.({currentTarget:this})}}
  if(key)nodes[key]=el
  return el
 }
 for(const id of ['newTask','account','btn-agents','close'])make('button','#'+id)
 const ctx={local:personal,URL,URLSearchParams,AbortSignal,AbortController,TextDecoderStream,crypto,structuredClone,
  location:{search:'',hash:'',pathname:'/'},confirm:()=>true,addEventListener(){},document:{querySelectorAll:()=>[]},
  localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)},profiles:{},notice:null,names,chosen:names[0],jobs:[],
  defaults:Object.fromEntries(names.map((id,i)=>[id,{name:['Milo','Nova','Pixel'][i],provider:id,role:'Creator',color:'#abcdef',research:false,instructions:''}])),
  statusUI(){},paintPerson(){},displayName:id=>ctx.profiles[id].name,providerTitle:id=>id,
  activeJob:id=>ctx.jobs.find(j=>j.agent===id&&j.active),exaRack:{active:false,signal:e=>events.push(e)},
  replayWith(id,sample){replays.push({id,sample});ctx.exaRack.active=true;ctx.dlg.open=false},
  focusDesk(id){ctx.dlg.open=false;ctx.chosen=id},dlg:{open:false,close(){this.open=false}},
  $:id=>nodes[id],add(el,tag,text,cls){const n=make(tag);n.textContent=text;n.className=cls;el.append(n);return n},
  panel(title,pic,html){ctx.dlg.open=true;ctx.title=title;ctx.html=html;ctx.document.activeElement=nodes['#close']
   for(const m of html.matchAll(/id="([^"]+)"/g))make('div','#'+m[1])},
  async fetch(url,opts){
   const action=url.split('/').pop(),b=JSON.parse(opts.body)
   requests.push({action,b});return backend(action,b)
  }}
 ctx.window=ctx;ctx.profiles=structuredClone(ctx.defaults)
 runInNewContext(src('public/'+(personal?'direct':'demo')+'.js'),ctx)
 const all=n=>[n,...n.children.flatMap(all)],find=(tag,t)=>all(nodes['#desktop']).find(e=>e.tag===tag&&(!t||e.textContent===t))
 const click=t=>{const n=find('button',t);assert.ok(n,'Missing '+t);return n.click()}
 const type=t=>{const n=find('textarea');n.value=t;n.oninput()}
 return {ctx,nodes,events,requests,replays,find,click,type}
}
test('Published and desktop entry points never load each other’s task client',async()=>{
 assert.match(page,/src="demo\.js/);assert.doesNotMatch(page,/direct\.js|web-agents|exa-client|connect\.js|chat\.js/)
 const local=personalPage(page)
 assert.match(local,/data-office="personal"/);assert.match(local,/src="direct\.js/)
 assert.doesNotMatch(local,/demo\.js|Create Your Own Office/)
 for(const m of page.matchAll(/src="([\w-]+\.js)/g)){
  const code=src('public/'+m[1])
  assert.doesNotMatch(code,/mcp\.exa\.ai|openrouter\.ai|\/desk-api\/|\/api\/(question|devin|account)|api\.anthropic|api\.openai/)
 }
 for(const path of ['/desk','/api/question','/api/devin','/desk-api/run','/api/account?action=issue']){
  assert.equal((await demoService(new Request('https://example.org'+path,{method:'POST'}),{})).status,404)
 }
})
test('Three matching recorded tasks, one Exa tour and no model or search requests',()=>{
 const {ctx,nodes,requests,replays}=ui(false)
 for(const [i,id] of names.entries()){
  ctx.visitDesk(id)
  assert.equal(ctx.title,ctx.displayName(id));assert.doesNotMatch(ctx.html,/data-seat=|textarea/)
  assert.match(ctx.html,[/Tokyo/,/gesture/,/robot name/][i])
  nodes['#watch'].onclick();assert.equal(ctx.demoPlaying(),id)
  assert.equal(ctx.demoLabel(),'Demo · Recorded task')
  const r=replays.at(-1);assert.equal(r.id,id)
  ctx.exaRack.active=false;ctx.demoFrame();assert.equal(ctx.demoLabel(),'View Sample Result')
  ctx.openResult();assert.ok(ctx.html.includes(r.sample.task));assert.equal(r.sample.result.length,3)
  for(const [,body] of r.sample.result)assert.ok(ctx.html.includes(body))
  nodes['#again'].onclick();assert.equal(replays.at(-1).id,id)
 }
 ctx.visitExa();assert.match(ctx.html,/Watch Exa Help/);nodes['#watch'].onclick()
 assert.equal(replays.at(-1).id,'Codex')
 nodes['#account'].onclick();assert.match(ctx.html,/night-shift#make-it-yours/);assert.match(ctx.html,/archive\/refs\/heads\/main.zip/)
 assert.equal(requests.length,0)
})
const reply=v=>Response.json(v)
const stream=(id,phase,data)=>new Response([JSON.stringify({id,phase}),JSON.stringify(data),''].join('\n'),{headers:{'Content-Type':'application/x-ndjson'}})
test('Panter keeps a new appearance, provider and role after reload. Its instructions never go to Exa.',async()=>{
 const saved=new Map(),backend=(action,b)=>action==='status'?reply({state:b.agent==='Claude Code'?'ready':'missing'}):
  action==='search'?stream(b.id,'search',{links:[],text:'Research excerpt'}):stream(b.id,'work',{answer:'Done'})
 const a=ui(true,backend,saved)
 a.ctx.visitDesk('Codex');await tick()
 assert.equal(a.find('a').textContent,'Install Codex')
 a.click('Agent Settings');await tick()
 const row=a.find('label','Name')
 row.children[0].value='Panter'
 a.find('label','Role').children[0].value='Director'
 a.find('label','Color').children[0].value='#445599'
 a.find('label','Instructions').children[0].value='Focus on lenses.'
 a.find('select').value='Claude Code';a.click('Save Changes');await tick()
 assert.equal(a.requests.at(-1).b.agent,'Claude Code')
 const b=ui(true,backend,saved);b.ctx.visitDesk('Codex');await tick()
 assert.equal(b.ctx.title,'Panter');assert.equal(b.ctx.profiles.Codex.color,'#445599')
 assert.equal(b.find('button','Start Task').disabled,true)
 b.type('Three shots');const opt=b.find('label','Search with Exa first').children[0];opt.checked=true;opt.onchange()
 b.click('Start Task');await tick();await tick()
 const [search,run]=b.requests.slice(-2)
 assert.equal(search.action,'search');assert.equal(search.b.instructions,undefined);assert.equal(search.b.role,undefined)
 assert.equal(run.b.seat,'Codex');assert.equal(run.b.agent,'Claude Code')
 assert.equal(run.b.role,'Director');assert.equal(run.b.instructions,'Focus on lenses.');assert.equal(run.b.sources,'Research excerpt')
 assert.deepEqual(b.events.map(e=>e.phase),['start','end'])
 b.ctx.visitDesk('Codex');assert.equal(b.ctx.title,'Panter · Result')
 assert.equal(b.find('p','Done').textContent,'Done')
 assert.equal(JSON.stringify([...saved]).includes('Three shots'),false)
 assert.equal(ui(true,backend,saved).ctx.profiles.Codex.research,true)
})
test('Sign-in cancellation keeps the draft and never dispatches a task',async()=>{
 const a=ui(true,action=>action==='status'?reply({state:'login'}):reply({error:'Canceled'}))
 a.ctx.visitDesk('Devin');await tick();a.type('Keep my draft')
 await a.click('Connect Devin');await tick()
 assert.equal(a.find('textarea').value,'Keep my draft')
 assert.deepEqual(a.requests.map(r=>r.action),['status','login','status'])
})
test('An Exa error waits for the user. Continue runs once without sources and Exa Only skips account checks.',async()=>{
 const a=ui(true,(action,b)=>action==='status'?reply({state:'ready'}):action==='search'?reply({error:'Quota reached'}):stream(b.id,'work',{answer:'Draft'}))
 a.ctx.visitDesk('Codex');await tick();a.type('Sample')
 const c=a.find('label','Search with Exa first').children[0];c.checked=true;c.onchange()
 a.click('Start Task');await tick();a.ctx.openResult()
 assert.ok(a.find('button','Retry Search'));assert.equal(a.requests.length,2)
 a.click('Continue Without Exa');await tick()
 assert.equal(a.requests.at(-1).b.sources,'')
 const b=ui(true,(action,d)=>action==='preferences'?reply({}):stream(d.id,'search',{text:'Results'}))
 b.ctx.visitExa();await tick();b.type('Solo');b.click('Search with Exa');await tick()
 assert.deepEqual(b.requests.map(r=>r.action),['preferences','search'])
 assert.equal(b.ctx.jobs[0].answer,'Results')
})
