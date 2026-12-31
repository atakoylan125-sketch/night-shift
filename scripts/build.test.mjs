import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, readFile, access } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from './build.mjs'
import { guestAssets } from './guest-links.mjs'

test('Guest export works under a repository path without an account server',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'night-shift-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  await build(pathToFileURL(dir+'/'))
  const load=name=>readFile(join(dir,name),'utf8')
  const html=await load('index.html')
  for(const file of guestAssets(html))await access(join(dir,file.split('?')[0]))
  assert.match(await load('account.js'),/https:\/\/night-shift\.atakoylan\.chatgpt\.site/)
  assert.doesNotMatch(await load('signals.js'),/fetch\(/)
  assert.match(await load('agents.js'),/src="\.\/Night-Shift-Exa.mp4"/)
  assert.match(await load('place.js'),/fetch\('\.\/places.json'\)/)
})

import { runInNewContext } from 'node:vm'
import { guestFiles } from './build.mjs'

test('Guest desk, links, automation control and copy action work without live credentials',async()=>{
 const files=await guestFiles()
 for(const name of ['account.js','signals.js','automations.js']){
  assert.doesNotMatch(files.get(name),/fetch\(|X-Night-Key|X-Night-Office|\/api\/automations/)
 }
 const nodes=new Map(),$=name=>{
  if(!nodes.has(name))nodes.set(name,{})
  return nodes.get(name)
 }
 const window={},names=['Codex','Claude Code','Devin','ChatGPT']
 let copied=''
 const context={window,names,chosen:names[1],$,location:{search:''},URLSearchParams,
   navigator:{clipboard:{writeText:async text=>{copied=text}}},panel(){},replayVegas(){}}
 runInNewContext(files.get('account.js'),context)
 for(const name of names){
  const {officeAccount,nightRuns}=window
  officeAccount.boardState(name)
  assert.equal($('#agentLink').href,'https://night-shift.atakoylan.chatgpt.site/?connect='+name.split(' ')[0].toLowerCase())
  assert.equal(nightRuns.busy(name),false)
  assert.equal(nightRuns.line(),null)
  assert.equal(nightRuns.label(),'')
  assert.equal(nightRuns.history().length,0)
  await officeAccount.copyBrief({agent:name,rules:'Private draft',prompt:'Keep local'})
  assert.equal(copied,'Private draft\n\nKeep local')
 }
 $('#autoHub').onclick()
 assert.equal($('#goHosted').href,'https://night-shift.atakoylan.chatgpt.site/?automations=1')
 assert.match(files.get('index.html'),/seat-picker\.js/)
})
