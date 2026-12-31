import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { preview } from './preview.mjs'

test('Guest preview loads room assets and keeps credentials off localhost', async t => {
  const app = preview().listen(0, '127.0.0.1')
  await once(app, 'listening')
  t.after(() => app.close())
  const base = 'http://127.0.0.1:' + app.address().port
  const page = await (await fetch(base)).text()
  assert.match(page, /id="world"/)
  for (const [,file] of page.matchAll(/(?:src|href)="([^"]+)"/g)) {
    assert.equal((await fetch(base + '/' + file, {method:'HEAD'})).status, 200, file)
  }
  const account = await fetch(base + '/api/account', {headers:{'oai-authenticated-user-id':'ignored'}})
  assert.deepEqual(await account.json(), {signedIn:false})
  assert.equal((await fetch(base + '/worker/desk.mjs')).status,404)
  assert.equal((await fetch(base + '/desk', {method:'POST'})).status,405)
  const signIn = await fetch(base + '/signin-with-chatgpt?return_to=bad', {redirect:'manual'})
  assert.equal(signIn.headers.get('location'),'https://night-shift.atakoylan.chatgpt.site/?connect=1')
})
