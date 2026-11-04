/** Install the actual npm tarball into a clean temporary project and compile public TypeScript usage. */
import { execFileSync } from 'node:child_process'
import { mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const temp = await mkdtemp(join(tmpdir(), 'rgbkun-consumer-'))
const consumer = join(temp, 'consumer')
const npm = (args, cwd) => {
  if (process.env.npm_execpath) return execFileSync(process.execPath, [process.env.npm_execpath, ...args], { cwd, encoding: 'utf8' }).trim()
  return execFileSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', args, { cwd, encoding: 'utf8', shell: process.platform === 'win32' }).trim()
}
try {
  await mkdir(consumer)
  const pkg = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'))
  await writeFile(join(consumer, 'package.json'), JSON.stringify({ private: true, type: 'module' }))
  const archive = npm(['pack', '--ignore-scripts', '--pack-destination', temp, '--silent'], root).split(/\r?\n/).at(-1)
  if (!archive || !archive.endsWith('.tgz')) throw new Error('npm pack did not produce a tarball')
  npm(['install', '--offline', '--ignore-scripts', '--no-audit', '--no-fund', '--package-lock=false', join(temp, archive)], consumer)
  const js = `import { createRGB, createLightbar, createBorder, createGlow, createBackground, createAmbient, createText } from '@blcklab/rgbkun';
import { resolveStops } from '@blcklab/rgbkun/color';
import { getEffectiveDuration } from '@blcklab/rgbkun/motion';
import { createLightbar as lightbarFromEffects } from '@blcklab/rgbkun/effects';
import { createRGB as rgbFromCore } from '@blcklab/rgbkun/core';
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
const require = createRequire(import.meta.url);
for (const fn of [createRGB,createLightbar,createBorder,createGlow,createBackground,createAmbient,createText,resolveStops,getEffectiveDuration,lightbarFromEffects,rgbFromCore]) if (typeof fn !== 'function') throw Error('Missing installed export');
const css = require.resolve('@blcklab/rgbkun/styles.css');
if (!existsSync(css)) throw Error('Missing installed stylesheet');
console.log('PASS installed ESM and public subpath exports');
`
  await writeFile(join(consumer, 'index.mjs'), js)
  execFileSync(process.execPath, [join(consumer, 'index.mjs')], { cwd: consumer, stdio: 'inherit' })
  const ts = `import {createLightbar,createBorder,createGlow,createBackground,createAmbient,createText,createRGB, type RGBKunController, type RGBKunOptions, type RGBKunColorStop} from '@blcklab/rgbkun';
import {resolveStops} from '@blcklab/rgbkun/color';
import {getEffectiveDuration} from '@blcklab/rgbkun/motion';
import {createText as textFromEffects} from '@blcklab/rgbkun/effects';
import {createRGB as rgbFromCore} from '@blcklab/rgbkun/core';
const stops: readonly RGBKunColorStop[] = [{color:'#ff0033',position:0},{color:'#00ccff',position:50}];
const config: RGBKunOptions = {target:'#receiving',palette:stops,glow:{direction:'inside',extent:120,falloff:1},thickness:1};
const c: RGBKunController = createLightbar(config);
c.update({glow:{extent:80},palette:'ocean'});c.pause();c.play();c.destroy();
for(const fn of [createRGB,createBorder,createGlow,createBackground,createAmbient,createText,textFromEffects,rgbFromCore]) { const instance: RGBKunController | null = null; void instance; void fn; }
void resolveStops(stops);void getEffectiveDuration(8000,1);
`
  await writeFile(join(consumer, 'usage.ts'), ts)
  await writeFile(join(consumer, 'tsconfig.json'), JSON.stringify({ compilerOptions: { target:'ES2022', module:'NodeNext', moduleResolution:'NodeNext', strict:true, skipLibCheck:true, noEmit:true }, files:['usage.ts'] }))
  // Windows Node 22/24 cannot reliably spawn a .cmd wrapper using execFileSync.
  // Execute the actual TypeScript JavaScript CLI with the current Node binary.
  // This also handles paths containing spaces and requires no platform shell.
  const require = createRequire(import.meta.url)
  let tscScript
  try {
    tscScript = require.resolve('typescript/bin/tsc')
  } catch (error) {
    if (error.code === 'MODULE_NOT_FOUND') {
      throw new Error('TypeScript is not installed locally. Run npm ci from the RGBKun root, then retry.', { cause: error })
    }
    throw error
  }
  try {
    execFileSync(process.execPath, [tscScript, '-p', 'tsconfig.json'], {
      cwd: consumer,
      stdio: 'pipe',
      encoding: 'utf8',
      windowsHide: true
    })
  } catch (error) {
    if (error.stdout) process.stderr.write(error.stdout)
    if (error.stderr) process.stderr.write(error.stderr)
    throw new Error('Installed-package TypeScript consumer verification failed', { cause: error })
  }
  console.log(`PASS installed strict TypeScript consumer for ${pkg.name}@${pkg.version}; no registry downloads`)
} finally {
  await rm(temp, { recursive: true, force: true })
}
