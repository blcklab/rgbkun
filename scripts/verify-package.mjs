/** Verify the exact npm file list and public ESM entry points before publishing. */
import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { pathToFileURL } from 'node:url'

const root = new URL('../', import.meta.url)
const cwd = fileURLToPath(root)
const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'))
const publicEntries = ['.', './core', './color', './motion', './effects']
const names = ['createRGB', 'createLightbar', 'createBorder', 'createGlow', 'createBackground']
if (pkg.dependencies && Object.keys(pkg.dependencies).length) throw new Error('RGBKun must have zero runtime dependencies')
if (pkg.peerDependencies && Object.keys(pkg.peerDependencies).length) throw new Error('RGBKun core must not need framework peer dependencies')
if (!pkg.exports['./styles.css']) throw new Error('Missing public CSS export')
if (!pkg.sideEffects?.includes('./dist/styles/rgbkun.css')) throw new Error('Bundlers need CSS listed under sideEffects')
const npm = process.env.npm_execpath
const command = npm ? process.execPath : (process.platform === 'win32' ? 'npm.cmd' : 'npm')
const args = [...(npm ? [npm] : []), 'pack', '--dry-run', '--json', '--ignore-scripts']
const pack = JSON.parse(execFileSync(command, args, { cwd, encoding: 'utf8', shell: !npm && process.platform === 'win32' }))
const files = pack[0]?.files?.map(entry => entry.path) ?? []
// The packed tarball is the public distribution budget, not the size of the example site.
const maxTarballBytes = 40 * 1024
if ((pack[0]?.size ?? Infinity) > maxTarballBytes) throw new Error(`npm tarball exceeds ${maxTarballBytes} byte M9 budget`)
const required = ['package.json', 'README.md', 'LICENSE', 'dist/styles/rgbkun.css']
for (const entry of publicEntries) {
  const declaration = pkg.exports[entry]
  if (!declaration?.types || !declaration?.default) throw new Error(`Malformed export: ${entry}`)
  required.push(declaration.types.replace(/^\.\//, ''), declaration.default.replace(/^\.\//, ''))
  const mod = await import(pathToFileURL(resolve(cwd, declaration.default)).href)
  if (entry === '.') for (const name of names) if (typeof mod[name] !== 'function') throw new Error(`Main export ${name} missing`)
  if (entry === './effects' && typeof mod.createLightbar !== 'function') throw new Error('Effects export missing')
}
for (const item of required) if (!files.includes(item)) throw new Error(`Missing npm file: ${item}`)
for (const item of files) if (/^(?:src|demo|tests|scripts|docs|\.github|\.internal)\//.test(item)) throw new Error(`Unexpected internal source in npm tarball: ${item}`)
const css = await readFile(new URL('../dist/styles/rgbkun.css', import.meta.url), 'utf8')
if (!css.includes('prefers-reduced-motion')) throw new Error('Reduced-motion CSS missing')
console.log(`PASS package audit: ${files.length} files, ${pack[0].size} bytes tarball, no runtime dependencies, SSR-safe public ESM exports`)
