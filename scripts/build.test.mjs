import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, readFile, access } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { runInNewContext } from 'node:vm'
import { build, guestFiles } from './build.mjs'
import { guestAssets } from './guest-links.mjs'

test('Static preview keeps media and desk controls under the repository path',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'night-shift-'))
 t.after(()=>rm(dir,{recursive:true,force:true}))
 await build(pathToFileURL(dir+'/'))
 const load=name=>readFile(join(dir,name),'utf8')
 const html=await load('index.html')
 const files=guestAssets(html).map(file=>file.split('?')[0])
 for(const file of files)await access(join(dir,file))
 assert.ok(files.includes('direct.js'))
 assert.doesNotMatch(html,/seat-picker\.js|automations\.js|autoHub/)
 assert.match(html,/id="newTask"/)
 assert.match(await load('direct.js'),/https:\/\/night-shift\.atakoylan\.chatgpt\.site/)
 assert.match(await load('agents.js'),/const local=false/)
 assert.match(await load('place.js'),/fetch\('\.\/places.json'\)/)
 assert.ok((await readFile(join(dir,'Night-Shift-Exa.mp4'))).length>0)
 for(const name of ['direct.js','signals.js','exa-client.js','privacy.js',...files.filter(n=>n==='chat.js')]){
  assert.doesNotMatch(await load(name),/fetch\(|X-Night-Key|X-Night-Office|desk-api|mcp\.exa\.ai|localStorage/)
 }
})

test('Guest desks support explicit replay, local copy and links without sending a draft',async()=>{
 const files=await guestFiles()
 const nodes=new Map(),$=name=>{
  if(!nodes.has(name))nodes.set(name,{})
  return nodes.get(name)
 }
 const window={},names=['Codex','Claude Code','Devin','ChatGPT']
 let copied='',replayed='',title=''
 const context={window,names,chosen:names[0],$,location:{search:''},URLSearchParams,
  navigator:{clipboard:{writeText:async text=>{copied=text}}},panel(t){title=t},replayWith(n){replayed=n}}
 runInNewContext(files.get('direct.js'),context)
 const site='https://night-shift.atakoylan.chatgpt.site/'
 for(const name of names){
  replayed=''
  window.openTask(name)
  assert.equal(title,name+' · Guest preview')
  assert.equal(replayed,'')
  $('#guestDraft').value='My private draft for '+name
  await $('#copyTask').onclick()
  assert.equal(copied,$('#guestDraft').value)
  assert.equal($('#goHosted').href,site+'?task=1')
  $('#sample').onclick()
  assert.equal(replayed,name)
  window.openTask(name,true)
  assert.equal($('#goHosted').href,site+'?exa=1')
 }
 $('#newTask').onclick()
 assert.equal($('#goHosted').href,site+'?task=1')
 context.navigator.clipboard=null
 let selected=false
 $('#guestDraft').select=()=>{selected=true}
 await $('#copyTask').onclick()
 assert.equal(selected,true)
})
