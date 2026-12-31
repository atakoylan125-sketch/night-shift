import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp,rm,readFile,access,writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from './build.mjs'
import { guestAssets } from './guest-links.mjs'
import { desktopFiles,retiredFiles,guestPage } from './guest.js'
import { mac,win } from '../worker/package-office.mjs'

test('Static preview keeps the room, media and GitHub links but blocks live clients',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'night-shift-'))
 t.after(()=>rm(dir,{recursive:true,force:true}))
 for(const name of [...desktopFiles,...retiredFiles])await writeFile(join(dir,name),'stale')
 await build(pathToFileURL(dir+'/'))
 const load=name=>readFile(join(dir,name),'utf8')
 const html=await load('index.html')
 const files=guestAssets(html).map(file=>file.split('?')[0])
 for(const file of files)await access(join(dir,file))
 assert.ok(files.includes('demo.js'))
 assert.match(html,/Meet the Team/)
 assert.match(html,/Create Your Own Office/)
 assert.match(await load('place.js'),/fetch\('\.\/places.json'\)/)
 assert.ok((await readFile(join(dir,'Night-Shift-Exa.mp4'))).length>0)
 for(const name of [...desktopFiles,...retiredFiles])await assert.rejects(access(join(dir,name)),{code:'ENOENT'})
 for(const name of ['demo.js','privacy.js'])assert.doesNotMatch(await load(name),/fetch\(|X-Night-Key|X-Night-Office|desk-api|mcp\.exa\.ai|localStorage/)
 const demo=await load('demo.js')
 for(const part of ['#make-it-yours','/archive/refs/heads/main.zip','Watch Exa Help','Replay'])assert.ok(demo.includes(part),part)
 assert.equal(demo,await readFile(new URL('../public/demo.js',import.meta.url),'utf8'))
 assert.throws(()=>guestPage(html.replace('src="demo.js','src="direct.js')))
})

test('Both repository launchers match the packaged files and start the helper in their own folder',async()=>{
 const read=name=>readFile(new URL('../Start Night Shift.'+name,import.meta.url),'utf8')
 assert.equal(await read('command'),mac)
 assert.equal(await read('cmd'),win)
 assert.ok(mac.includes('dirname "$0"'))
 assert.ok(win.includes('cd /d "%~dp0"'))
 for(const script of [mac,win]){
  assert.ok(script.includes('https://nodejs.org/en/download'))
  assert.ok(script.includes('worker/companion.mjs'))
 }
})
