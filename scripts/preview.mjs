import { createServer } from 'node:http'
import { readFile, readdir } from 'node:fs/promises'
import { extname } from 'node:path'
import { pathToFileURL } from 'node:url'
import { research } from '../worker/research.mjs'

const root = new URL('../public/', import.meta.url)
const hosted = 'https://night-shift.atakoylan.chatgpt.site/'
const files = new Set((await readdir(root, {withFileTypes: true}))
  .filter(item => item.isFile() && !item.name.startsWith('.')).map(item => '/' + item.name))
const types = {
  '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json',
  '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp',
  '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4'
}

// Guest mode only. No public listener, account headers or real agent credentials.
export function preview() {
  const server = createServer(async (req, res) => {
    const host = '127.0.0.1:' + server.address().port
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Referrer-Policy', 'no-referrer')
    const reply = (status, type, body) => {
      res.writeHead(status, {'Content-Type': type})
      res.end(req.method === 'HEAD' ? undefined : body)
    }
    if (req.headers.host !== host) return reply(403, 'text/plain', 'Use the printed local address.')
    if (!['GET','HEAD'].includes(req.method)) return reply(405, 'text/plain', 'Local preview is read-only.')
    try {
      const path = req.url.split('?')[0]
      if (path === '/api/account' || path === '/api/exa-status') {
        const result = await research(new Request('http://' + host + path), null)
        return reply(result.status, 'application/json', await result.text())
      }
      if (path === '/signin-with-chatgpt') {
        res.writeHead(302, {Location: hosted + '?connect=1'})
        return res.end()
      }
      if (path === '/' || path === '/index.html') {
        const page = await readFile(new URL('../worker/studio.html', import.meta.url),'utf8')
        return reply(200, 'text/html; charset=utf-8', page.replace('<title>Night Shift</title>', '<title>Night Shift · Guest preview</title>'))
      }
      const type = types[extname(path)]
      if (!files.has(path) || !type) return reply(404, 'text/plain', 'Not found')
      let data = await readFile(new URL(path.slice(1), root))
      if (path === '/account.js') data = data.toString().replace('Sign in with ChatGPT ↗', 'Open the hosted office to sign in ↗')
      return reply(200, type, data)
    } catch {
      return reply(500, 'text/plain', 'Preview file unavailable.')
    }
  })
  return server
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT || 4173)
  if (!Number.isInteger(port) || port < 1 || port > 65535 || port === 48763) {
    throw Error('Select a port from 1 to 65535 other than the companion port 48763.')
  }
  preview().listen(port, '127.0.0.1', () => {
    console.log('Night Shift · Guest preview at http://127.0.0.1:' + port + '/')
    console.log('Live accounts and agent pairing use ' + hosted)
  })
}
