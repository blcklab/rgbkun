import { createLightbar, createAmbient, createText } from '../dist/index.js'

const $ = (id) => document.getElementById(id)
let effects = []
let paused = false
const custom = (position) => [
  { color: '#ff405b', position: 0 },
  { color: '#36dec6', position },
  { color: '#8e65fc', position: 75 }
]
function palette() { return $('palette').value === 'custom' ? custom(Number($('weight').value)) : $('palette').value }
const create = () => {
  const colors = palette()
  effects = [
    createText({ target: '#hero-text', palette: colors, motion: 'flow', duration: 13000, interpolation: 'oklab' }),
    createLightbar({ target: '#light-section', placement: 'top', thickness: 1, palette: colors, motion: 'flow', duration: 8000, glow: { direction: 'inside', extent: Number($('extent').value), opacity: Number($('opacity').value), blur: 14, falloff: 1 } }),
    createAmbient({ target: '#ambient', palette: colors, motion: $('motion').value, duration: 11000, ambient: { size: Number($('size').value), blur: Number($('blur').value) }, intensity: .7 }),
    createText({ target: '#sample-text', palette: colors, motion: 'flow', duration: 8000 }),
    createLightbar({ target: '#weighted-bar', placement: 'fill', thickness: 2, palette: colors, motion: 'flow', duration: 8000, glow: { blur: 9, opacity: .5 } })
  ]
}
create()
function update() {
  const colors = palette()
  const speed = Number($('speed').value)
  effects[0].update({ palette: colors, speed })
  effects[1].update({ palette: colors, speed, glow: { extent: Number($('extent').value), opacity: Number($('opacity').value) } })
  effects[2].update({ palette: colors, speed, motion: $('motion').value, ambient: { size: Number($('size').value), blur: Number($('blur').value) } })
  effects[3].update({ palette: colors, speed })
  effects[4].update({ palette: colors, speed })
  for (const [id, suffix] of [['weight', '%'], ['extent', 'px'], ['size', '%'], ['blur', 'px'], ['speed', '×']]) $('' + id + '-value').textContent = $('' + id).value + suffix
  $('opacity-value').textContent = `${Math.round(Number($('opacity').value) * 100)}%`
}
for (const field of document.querySelectorAll('.controls input, .controls select')) field.addEventListener('input', update)
$('pause').addEventListener('click', () => {
  paused = !paused
  for (const effect of effects) paused ? effect.pause() : effect.play()
  $('pause').textContent = paused ? 'Resume all' : 'Pause all'
  $('status').textContent = paused ? 'Paused · original content is unchanged.' : 'Live · click Pause to stop every effect.'
})
window.addEventListener('pagehide', () => effects.forEach(effect => effect.destroy()), { once: true })
