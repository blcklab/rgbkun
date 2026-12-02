import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { join, dirname } from 'node:path'
import * as module from '../dist/index.js'

const root = fileURLToPath(new URL('../', import.meta.url))
const json = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'))
const pkg = json('package.json')
const manifest = json('.principia/playground.json')
const config = json('principia.config.json')
const sourceCss = readFileSync(join(root, 'src/styles/rgbkun.css'), 'utf8')

test('Principia examples use the matching package version, local schemas and complete folders', async () => {
  assert.equal(config.entry, 'README.md')
  assert.equal(config.content.root, 'docs')
  for (const [file, value] of [['principia.config.json', config], ['.principia/playground.json', manifest]]) {
    const schema = JSON.parse(readFileSync(join(root, dirname(file), value.$schema), 'utf8'))
    assert.ok(schema.$schema)
  }
  assert.equal(manifest.plugins.length, 2)
  for (const plugin of manifest.plugins) {
    assert.equal(plugin.asset.package, pkg.name)
    assert.equal(plugin.asset.version, pkg.version)
    assert.equal(plugin.asset.path, 'dist/index.js')
    assert.deepEqual(readdirSync(join(root, plugin.examplesRoot)).sort(), plugin.examples.map(e => e.id).sort())
    assert.ok(plugin.examples.some(e => e.id === plugin.defaultExample))
    for (const ex of plugin.examples) {
      const folder = join(root, plugin.examplesRoot, ex.id)
      const runner = await import(pathToFileURL(join(folder, 'main.js')))
      assert.equal(typeof runner.run, 'function')
      const controls = JSON.parse(readFileSync(join(folder, 'controls.json'), 'utf8'))
      assert.equal(new Set(controls.map(c => c.id)).size, controls.length)
      for (const control of controls) {
        assert.match(control.id, /^[a-z][a-z0-9-]*$/)
        if (control.type === 'select') assert.ok(control.options.some(o => o.value === control.default))
        if (control.type === 'number') assert.ok(control.default >= control.min && control.default <= control.max)
      }
      if (plugin.adapter === 'dom') {
        const html = readFileSync(join(folder, 'index.html'), 'utf8')
        assert.match(html, /<main/)
        const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1])
        assert.ok(ids.length > 0)
        assert.equal(new Set(ids).size, ids.length)
        for (const id of ids) assert.match(id, /^rgbkun-[a-z][a-z0-9-]*$/, 'Use namespaced IDs to avoid DOMPurify clobbering protection')
        const runnerSource = readFileSync(join(folder, 'main.js'), 'utf8')
        for (const match of runnerSource.matchAll(/['"](#rgbkun-[a-z0-9-]+)['"]/g)) {
          assert.ok(ids.includes(match[1].slice(1)), 'Missing HTML target: ' + match[1])
        }
        assert.doesNotMatch(runnerSource, /['"]#target['"]/, 'Generic target ID is stripped by DOMPurify')
        assert.ok(readFileSync(join(folder, 'style.css'), 'utf8').includes(sourceCss), 'Update the preview stylesheet snapshot for ' + ex.id)
      } else {
        const inputs = Object.fromEntries(controls.map(c => [c.id, c.default]))
        const result = runner.run({ module, inputs })
        assert.deepEqual(structuredClone(result), result)
        if (ex.id === 'palette-stops') {
          assert.deepEqual(result.colors, module.resolvePalette(inputs.palette))
          assert.match(result.gradient, /^linear-gradient/)
        } else if (ex.id === 'motion-timing') {
          assert.equal(result.cycleMs, inputs.duration / inputs.speed)
          assert.equal(runner.run({ module, inputs: { ...inputs, direction: 'up', speed: 2 } }).cycleMs, inputs.duration / 2)
        }
      }
    }
  }
})
