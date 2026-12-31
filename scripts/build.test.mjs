import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, readFile, access } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from './build.mjs'

test('Guest export works under a repository path without an account server',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'night-shift-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  await build(pathToFileURL(dir+'/'))
  const load=name=>readFile(join(dir,name),'utf8')
  const html=await load('index.html')
  for(const [,file] of html.matchAll(/(?:src|href)="([^"?]+)/g))await access(join(dir,file))
  assert.match(await load('account.js'),/https:\/\/night-shift\.atakoylan\.chatgpt\.site/)
  assert.doesNotMatch(await load('signals.js'),/fetch\(/)
  assert.match(await load('agents.js'),/src="\.\/Night-Shift-Exa.mp4"/)
  assert.match(await load('place.js'),/fetch\('\.\/places.json'\)/)
})
