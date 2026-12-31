import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { preview } from './preview.mjs'
import { guestAssets } from './guest-links.mjs'

test('Guest preview loads room assets and keeps credentials off localhost', async t => {
  const app = preview().listen(0, '127.0.0.1')
  await once(app, 'listening')
  t.after(() => app.close())
  const base = 'http://127.0.0.1:' + app.address().port
  const page = await (await fetch(base)).text()
  assert.match(page, /id="world"/)
  for (const file of guestAssets(page)) {
    assert.equal((await fetch(base + '/' + file, {method:'HEAD'})).status, 200, file)
  }
  const account = await fetch(base + '/api/account', {headers:{'oai-authenticated-user-id':'ignored'}})
  assert.deepEqual(await account.json(), {signedIn:false})
  assert.equal((await fetch(base + '/worker/desk.mjs')).status,404)
  assert.equal((await fetch(base + '/desk', {method:'POST'})).status,405)
  const signIn = await fetch(base + '/signin-with-chatgpt?return_to=bad', {redirect:'manual'})
  assert.equal(signIn.headers.get('location'),'https://night-shift.atakoylan.chatgpt.site/?connect=1')
})

test('Local requests use the same guest adapter as exported copies', async t=>{
 const app=preview().listen(0,'127.0.0.1')
 await once(app,'listening')
 t.after(()=>app.close())
 const base='http://127.0.0.1:'+app.address().port
 for(const file of ['account.js','automations.js','signals.js']){
  const r=await fetch(base+'/'+file+'?v=shift25')
  assert.equal(r.status,200)
  assert.doesNotMatch(await r.text(),/fetch\(|X-Night-Key|X-Night-Office/)
 }
 for(const path of ['/hooks','/api/automations','/mcp','/desk']){
  assert.equal((await fetch(base+path,{method:'POST'})).status,405)
 }
 assert.equal((await fetch(base+'/api/automations')).status,404)
})
