import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'

const require = createRequire(import.meta.url)

test('cross-platform TypeScript CLI runs through Node with paths containing spaces', () => {
  const compiler = require.resolve('typescript/bin/tsc')
  const folder = mkdtempSync(join(tmpdir(), 'rgbkun windows path with spaces '))
  try {
    writeFileSync(join(folder, 'sample.ts'), 'const greeting: string = "hello"; void greeting;\n')
    writeFileSync(join(folder, 'tsconfig.json'), JSON.stringify({ compilerOptions: { strict: true, noEmit: true }, files: ['sample.ts'] }))
    const result = execFileSync(process.execPath, [compiler, '-p', 'tsconfig.json'], { cwd: folder, encoding: 'utf8' })
    assert.equal(result, '')
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
})

// The package name, lockfile and metadata must stay aligned for tag publishing.
test('stable RGBKun branding and provenance metadata are consistent', () => {
  const root = new URL('../', import.meta.url)
  const pkg = JSON.parse(readFileSync(new URL('package.json', root), 'utf8'))
  const lock = JSON.parse(readFileSync(new URL('package-lock.json', root), 'utf8'))
  assert.equal(pkg.name, '@blcklab/rgbkun')
  assert.equal(lock.name, pkg.name)
  assert.equal(lock.packages[''].name, pkg.name)
  assert.equal(pkg.repository?.url, 'git+https://github.com/blcklab/rgbkun.git')
  assert.equal(pkg.homepage, 'https://github.com/blcklab/rgbkun#readme')
  assert.equal(pkg.bugs?.url, 'https://github.com/blcklab/rgbkun/issues')
  assert.equal(pkg.exports['./styles.css'], './dist/styles/rgbkun.css')
  assert.ok(pkg.sideEffects.includes('./dist/styles/rgbkun.css'))
})
