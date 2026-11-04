import { createLightbar, createBorder, createAmbient, createText } from '../dist/index.js'

const result = document.querySelector('#results')
const card = document.querySelector('#rgb-card')
const palette = [{ color: '#fa406a', position: 0 }, { color: '#eaa746', position: 21 }, { color: '#36eac7', position: 48 }, { color: '#528cff', position: 73 }, { color: '#c455fd', position: 88 }]
let controllers = []
let border
let instances = 0

const status = (message) => { result.textContent = message }
function mount() {
  const edge = createLightbar({ target: '#receiving', placement: 'top', thickness: 1, palette, motion: 'flow', duration: 9000, glow: { direction: 'inside', extent: 125, blur: 13, opacity: .30, falloff: 1 } })
  border = createBorder({ target: card, palette: 'cyber', thickness: 1.5, motion: 'flow', autoPause: false })
  const ambient = createAmbient({ target: '#ambient-card', palette: 'aurora', motion: 'drift', intensity: .45, ambient: { size: 40, blur: 24 } })
  const title = createText({ target: '#rainbow-title', palette: 'ice', motion: 'flow', duration: 11000 })
  controllers = [edge, border, ambient, title]
  instances++
}
function teardown() { for (const c of controllers.reverse()) c.destroy(); controllers = [] }
function validate() {
  const effect = border
  const originalThickness = effect.element.style.getPropertyValue('--rgbkun-thickness')
  const origAdd = card.addEventListener
  let threw = false
  card.addEventListener = function(name, listener, opts) {
    if (name === 'pointermove') throw new Error('Simulated browser listener failure')
    return origAdd.call(this, name, listener, opts)
  }
  try { effect.update({ thickness: 7, interaction: { mode: 'pointer', radius: 140 } }) }
  catch (error) { threw = error.message.includes('Simulated browser listener failure') }
  finally { card.addEventListener = origAdd }
  const restored = effect.element.style.getPropertyValue('--rgbkun-thickness') === originalThickness
    && !card.querySelector('.rgbkun__track--interaction')
    && effect.getState() === 'playing'
  if (!threw || !restored) { status('FAIL — aborted update did not fully restore the original effect'); return false }
  effect.update({ thickness: 2.5, interaction: { mode: 'hover', intensity: .7 } })
  const recovered = effect.element.style.getPropertyValue('--rgbkun-thickness') === '2.5px'
  effect.update({ thickness: 1.5, interaction: false })
  const clean = !card.querySelector('.rgbkun__track--interaction')
  status(`PASS — failed update rolled back, subsequent updates succeeded, listeners restored.\nActive effects: ${controllers.length} · mount cycles: ${instances} · reactive recovery: ${recovered && clean ? 'PASS' : 'FAIL'}`)
  return recovered && clean
}
mount()
window.__rgbkunM8 = { get controllers(){return controllers}, get border(){return border}, mount, teardown, validate }
document.querySelector('#verify').addEventListener('click', validate)
document.querySelector('#pause').addEventListener('click', () => { controllers.forEach(c => c.pause()); status('All effects paused manually.') })
document.querySelector('#resume').addEventListener('click', () => { controllers.forEach(c => c.play()); status('All effects resumed.') })
document.querySelector('#cycle').addEventListener('click', () => { teardown(); mount(); status(`Clean remount ${instances}. Active effects: ${controllers.length}.`) })
