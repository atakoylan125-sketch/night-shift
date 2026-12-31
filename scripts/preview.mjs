import { createServer } from 'node:http'
import { readFile, readdir } from 'node:fs/promises'
import { extname } from 'node:path'
import { pathToFileURL } from 'node:url'
import { guestFiles } from './build.mjs'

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
        return reply(200, 'application/json', JSON.stringify(path === '/api/account' ? {signedIn:false} : {phase:'offline'}))
      }
      if (path === '/signin-with-chatgpt') {
        res.writeHead(302, {Location: hosted + '?task=1'})
        return res.end()
      }
      const file = path === '/' ? 'index.html' : path.slice(1)
      const type = types[extname(file)]
      if ((file !== 'index.html' && !files.has(path)) || !type) return reply(404, 'text/plain', 'Not found')
      const overrides = await guestFiles()
      const data = overrides.get(file) ?? await readFile(new URL(file,root))
      return reply(200, type, data)
    } catch {
      return reply(500, 'text/plain', 'Preview file unavailable.')
    }
  })
  return server
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT || 4173)
  if (!Number.isInteger(port) || port < 1 || port > 65535 || [48763,48764].includes(port)) {
    throw Error('Select a port from 1 to 65535 other than companion ports 48763 and 48764.')
  }
  preview().listen(port, '127.0.0.1', () => {
    console.log('Night Shift · Guest preview at http://127.0.0.1:' + port + '/')
    console.log('Live accounts and agent pairing use ' + hosted)
  })
}
