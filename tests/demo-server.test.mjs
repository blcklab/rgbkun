import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { once } from 'node:events'
import { createDemoServer } from '../scripts/demo-server.mjs'

test('demo server serves ESM, styles, pages and redirects without extra dependencies', async () => {
  const root = await mkdtemp(join(tmpdir(), 'rgbkun demo path with spaces '))
  const server = createDemoServer({ root })
  try {
    for (const [path, contents] of [
      ['demo/index.html', '<h1>RGBKun demo</h1>'],
      ['dist/index.js', 'export const test = true'],
      ['dist/styles/rgbkun.css', '.rgbkun{color:red}'],
      ['examples/production-site/index.html', '<h1>RGBKun production</h1>'],
      ['.internal/secrets.txt', 'private'],
      ['src/index.ts', 'private']
    ]) {
      const target = join(root, path)
      await mkdir(join(target, '..'), { recursive: true })
      await writeFile(target, contents)
    }
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const url = `http://127.0.0.1:${server.address().port}`
    const home = await fetch(`${url}/`, { redirect: 'manual' })
    assert.equal(home.status, 302)
    assert.equal(home.headers.get('location'), '/demo/')

    const demo = await fetch(`${url}/demo/`)
    assert.equal(demo.status, 200)
    assert.match(demo.headers.get('content-type'), /text\/html/)
    assert.match(await demo.text(), /RGBKun demo/)

    const esm = await fetch(`${url}/dist/index.js`)
    assert.equal(esm.status, 200)
    assert.match(esm.headers.get('content-type'), /javascript/)

    const stylesheet = await fetch(`${url}/dist/styles/rgbkun.css`)
    assert.equal(stylesheet.status, 200)
    assert.match(stylesheet.headers.get('content-type'), /text\/css/)
    const head = await fetch(`${url}/examples/production-site/`, { method: 'HEAD' })
    assert.equal(head.status, 200)
    assert.equal(await head.text(), '')

    for (const path of ['/.internal/secrets.txt', '/src/index.ts', '/package.json', '/docs/README.md', '/demo/%2e%2e/.internal/secrets.txt', '/demo/%2F..%2F.internal/secrets.txt']) {
      const request = await fetch(`${url}${path}`)
      assert.equal(request.status, 404, path)
    }
    const post = await fetch(`${url}/demo/`, { method: 'POST' })
    assert.equal(post.status, 405)
    assert.equal(post.headers.get('allow'), 'GET, HEAD')
  } finally {
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()))
    await rm(root, { recursive: true, force: true })
  }
})
