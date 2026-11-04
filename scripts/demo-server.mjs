/**
 * Minimal development-only HTTP server for the RGBKun demos.
 * Uses Node built-ins, serves only public demo/example/build assets, and never
 * ships inside the published npm package.
 */
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { resolve, relative, isAbsolute, extname, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const projectRoot = fileURLToPath(new URL('../', import.meta.url))
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2'
}

function response(res, status, text, extra = {}, head = false) {
  const body = Buffer.from(text)
  res.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Content-Length': body.length,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...extra
  })
  res.end(head ? undefined : body)
}

export function createDemoServer({ root = projectRoot } = {}) {
  const base = resolve(root)
  const permitted = [
    resolve(base, 'demo'),
    resolve(base, 'examples', 'production-site'),
    resolve(base, 'dist')
  ]

  return createServer(async (req, res) => {
    const head = req.method === 'HEAD'
    if (req.method !== 'GET' && !head) {
      response(res, 405, 'Method not allowed', { Allow: 'GET, HEAD' }, head)
      return
    }

    let pathname
    try {
      pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname)
    } catch {
      response(res, 400, 'Invalid URL', {}, head)
      return
    }

    if (pathname === '/') {
      res.writeHead(302, { Location: '/demo/', 'Cache-Control': 'no-store' })
      res.end()
      return
    }
    if (pathname === '/demo' || pathname === '/examples/production-site') {
      res.writeHead(302, { Location: `${pathname}/`, 'Cache-Control': 'no-store' })
      res.end()
      return
    }

    // Serve only the demo, its full example, and the built ESM/CSS tree. This
    // keeps .internal, node_modules, repository metadata and source private.
    if (!pathname.startsWith('/') || pathname.includes('\\') || pathname.includes('\0') || pathname.split('/').some(part => part.startsWith('.'))) {
      response(res, 404, 'Not found', {}, head)
      return
    }
    const file = resolve(base, `.${pathname}${pathname.endsWith('/') ? 'index.html' : ''}`)
    const allowed = permitted.some(folder => {
      const path = relative(folder, file)
      return path !== '..' && !path.startsWith(`..${sep}`) && !isAbsolute(path)
    })
    const type = MIME[extname(file).toLowerCase()]
    if (!allowed || !type) {
      response(res, 404, 'Not found', {}, head)
      return
    }

    try {
      const details = await stat(file)
      if (!details.isFile()) {
        response(res, 404, 'Not found', {}, head)
        return
      }
      const data = await readFile(file)
      res.writeHead(200, {
        'Content-Type': type,
        'Content-Length': data.length,
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff'
      })
      res.end(head ? undefined : data)
    } catch (error) {
      if (error?.code === 'ENOENT' || error?.code === 'ENOTDIR') {
        response(res, 404, 'Not found. Run npm run demo to build the files first.', {}, head)
      } else {
        console.error('RGBKun demo server error:', error)
        response(res, 500, 'Internal server error', {}, head)
      }
    }
  })
}

function parsePort(argv) {
  const flag = argv.indexOf('--port')
  const candidate = flag !== -1 ? argv[flag + 1] : (process.env.PORT ?? '8000')
  const port = Number(candidate)
  if (flag !== -1 && (flag + 2 !== argv.length || !candidate)) {
    throw new Error('Usage: npm run demo -- --port 9000')
  }
  if (!/^\d+$/.test(String(candidate)) || !Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('Port must be an integer between 1 and 65535.')
  }
  return port
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const port = parsePort(process.argv.slice(2))
    const server = createDemoServer()
    server.on('error', (error) => {
      if (error.code === 'EADDRINUSE') {
        console.error(`Port ${port} is already in use. Try: npm run demo -- --port 9000`)
      } else {
        console.error(error)
      }
      process.exitCode = 1
    })
    server.listen(port, '127.0.0.1', () => {
      console.log(`\nRGBKun demo is running (Ctrl+C to stop)\n`)
      console.log(`  Playground:   http://localhost:${port}/demo/`)
      console.log(`  Edge glow:    http://localhost:${port}/demo/edge.html`)
      console.log(`  Full website: http://localhost:${port}/examples/production-site/\n`)
    })
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
