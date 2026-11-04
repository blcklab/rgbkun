import { createLightbar, createBorder, createGlow, createBackground } from '../dist/index.js'

// This playground imports the exact compiled entry point that npm consumers use.
const DEFAULTS = {
  underglow: { target: '#underglow', placement: 'top', thickness: 1, length: '100%', align: 'start', palette: 'spectrum', interpolation: 'oklab', motion: 'flow', direction: 'right', duration: 8000, speed: 1, intensity: 1, radius: 0, glow: { blur: 12, opacity: .42, direction: 'inside', extent: 80, falloff: 1 } },
  lightbar: { target: '#lightbar', placement: 'bottom', thickness: 1, length: '100%', align: 'start', palette: 'spectrum', motion: 'flow', direction: 'right', duration: 8000, speed: 1, intensity: 1, glow: { blur: 9, opacity: 0.48 } },
  border: { target: '#border', thickness: 2, palette: 'neon', motion: 'flow', direction: 'right', duration: 8000, speed: 1, intensity: 1, glow: { blur: 6, opacity: 0.28 } },
  glow: { target: '#glow', palette: 'aurora', motion: 'breathe', direction: 'right', duration: 6000, speed: 1, intensity: .7, glow: { blur: 22, opacity: .48 } },
  background: { target: '#background', palette: 'sunset', motion: 'flow', direction: 'right', duration: 12000, speed: 1, intensity: .35, glow: false }
}
const FACTORIES = { underglow: createLightbar, lightbar: createLightbar, border: createBorder, glow: createGlow, background: createBackground }
const EFFECT_NAMES = { underglow: 'createLightbar', lightbar: 'createLightbar', border: 'createBorder', glow: 'createGlow', background: 'createBackground' }
const clone = (value) => structuredClone(value)
const configs = Object.fromEntries(Object.entries(DEFAULTS).map(([key, value]) => [key, clone(value)]))
const effects = Object.fromEntries(Object.entries(configs).map(([key, value]) => [key, FACTORIES[key](value)]))
const selected = document.getElementById('surface')
const fieldIds = ['palette', 'interpolation', 'radius', 'motion', 'direction', 'placement', 'thickness', 'length', 'align', 'speed', 'intensity', 'glow-enabled', 'glow-direction', 'extent', 'falloff', 'blur', 'opacity', 'color1', 'color2', 'color3']
const fields = Object.fromEntries(fieldIds.map(id => [id, document.getElementById(id)]))
const readoutIds = ['thickness', 'length', 'speed', 'intensity', 'blur', 'opacity', 'radius', 'extent', 'falloff']
const readouts = Object.fromEntries(readoutIds.map(id => [id, document.getElementById(`${id}-value`)]))
const snippet = document.getElementById('snippet')
const status = document.getElementById('status')
const toggle = document.getElementById('play-toggle')
const examples = document.querySelectorAll('[data-example]')
let customColors = ['#ff3864', '#3df8dc', '#7668ff']

function configForUI(config) {
  return {
    ...config,
    palette: Array.isArray(config.palette) ? 'custom' : config.palette,
    glow: Boolean(config.glow),
    blur: config.glow && typeof config.glow === 'object' ? config.glow.blur : 9,
    opacity: config.glow && typeof config.glow === 'object' ? config.glow.opacity : .45,
    'glow-direction': config.glow && typeof config.glow === 'object' ? (config.glow.direction ?? 'both') : 'both',
    extent: config.glow && typeof config.glow === 'object' ? (config.glow.extent ?? config.glow.spread ?? 48) : 48,
    falloff: config.glow && typeof config.glow === 'object' ? (config.glow.falloff ?? 1) : 1,
    interpolation: config.interpolation ?? 'srgb',
    radius: config.radius ?? 12,
    length: Number.parseInt(config.length, 10)
  }
}

function writeValues() {
  const key = selected.value
  const c = configForUI(configs[key])
  for (const id of fieldIds) {
    if (id in c && fields[id] && id !== 'glow') fields[id].value = String(c[id])
  }
  fields['glow-enabled'].value = c.glow ? 'on' : 'off'
  if (Array.isArray(configs[key].palette)) customColors = [...configs[key].palette]
  ;['color1', 'color2', 'color3'].forEach((id, index) => { fields[id].value = customColors[index] ?? '#ffffff' })
  updateVisibility()
  updateReadouts()
  updateSnippet()
  for (const element of examples) element.classList.toggle('is-selected', element.dataset.example === key)
  toggle.textContent = effects[key].getState() === 'paused' ? 'Play effect' : 'Pause effect'
}

function updateVisibility() {
  const key = selected.value
  const isLine = key === 'lightbar' || key === 'underglow'
  const isAmbient = key === 'glow' || key === 'background'
  for (const id of ['placement', 'length', 'align']) {
    fields[id].closest('.field').hidden = !isLine
  }
  fields.thickness.closest('.field').hidden = isAmbient
  fields['glow-enabled'].disabled = key === 'glow'
  fields['glow-enabled'].closest('.field').hidden = key === 'glow'
  for (const id of ['blur', 'opacity', 'glow-direction', 'extent', 'falloff']) fields[id].closest('.field').hidden = key === 'background' || (key !== 'glow' && fields['glow-enabled'].value === 'off')
  document.getElementById('custom-colors').hidden = fields.palette.value !== 'custom'
}

function updateReadouts() {
  readouts.thickness.textContent = `${fields.thickness.value}px`
  readouts.length.textContent = `${fields.length.value}%`
  readouts.speed.textContent = `${Number(fields.speed.value).toFixed(2)}×`
  readouts.intensity.textContent = `${Math.round(Number(fields.intensity.value) * 100)}%`
  readouts.blur.textContent = `${fields.blur.value}px`
  readouts.opacity.textContent = `${Math.round(Number(fields.opacity.value) * 100)}%`
  readouts.radius.textContent = `${fields.radius.value}px`
  readouts.extent.textContent = `${fields.extent.value}px`
  readouts.falloff.textContent = `${Math.round(Number(fields.falloff.value) * 100)}%`
}

function makeConfig() {
  const key = selected.value
  const previous = configs[key]
  const glow = key === 'background' ? false : key === 'glow' || fields['glow-enabled'].value === 'on'
  return {
    ...previous,
    interpolation: fields.interpolation.value,
    radius: Number(fields.radius.value),
    palette: fields.palette.value === 'custom' ? ['color1', 'color2', 'color3'].map(id => fields[id].value) : fields.palette.value,
    motion: fields.motion.value,
    direction: fields.direction.value,
    placement: fields.placement.value,
    length: `${fields.length.value}%`,
    align: fields.align.value,
    thickness: Number(fields.thickness.value),
    speed: Number(fields.speed.value),
    intensity: Number(fields.intensity.value),
    glow: glow ? { blur: Number(fields.blur.value), opacity: Number(fields.opacity.value), direction: fields['glow-direction'].value, extent: Number(fields.extent.value), falloff: Number(fields.falloff.value) } : false
  }
}

function updateSnippet() {
  const key = selected.value
  const c = configs[key]
  const object = {
    target: c.target,
    palette: c.palette,
    interpolation: c.interpolation,
    radius: c.radius,
    motion: c.motion,
    direction: c.direction,
    ...((key === 'lightbar' || key === 'underglow') ? { placement: c.placement, thickness: c.thickness, length: c.length, align: c.align } : {}),
    ...(key === 'border' ? { thickness: c.thickness } : {}),
    speed: c.speed,
    intensity: c.intensity,
    glow: c.glow
  }
  // Output is ordinary copyable JS; values are JSON-serialized to avoid unsafe eval.
  const properties = Object.entries(object).map(([name, value]) => `  ${name}: ${JSON.stringify(value)}`).join(',\n')
  snippet.textContent = `import { ${EFFECT_NAMES[key]} } from '@blcklab/rgbkun'\nimport '@blcklab/rgbkun/styles.css'\n\nconst light = ${EFFECT_NAMES[key]}({\n${properties}\n})\n\n// Later: light.update({ speed: 1.5 })\n// Cleanup: light.destroy()`
}

function updateSelected() {
  const key = selected.value
  try {
    const next = makeConfig()
    const { target: _target, ...patch } = next
    effects[key].update(patch)
    configs[key] = next
    status.textContent = `${key} updated`
    updateVisibility()
    updateReadouts()
    updateSnippet()
  } catch (error) {
    status.textContent = error instanceof Error ? error.message : 'Invalid configuration'
  }
}

selected.addEventListener('change', () => { writeValues(); status.textContent = `Editing ${selected.value}` })
for (const field of Object.values(fields)) field.addEventListener('input', updateSelected)
for (const example of examples) {
  example.addEventListener('click', () => {
    selected.value = example.dataset.example
    writeValues()
    status.textContent = `Editing ${selected.value}`
  })
}

toggle.addEventListener('click', () => {
  const effect = effects[selected.value]
  if (effect.getState() === 'paused') effect.play()
  else effect.pause()
  toggle.textContent = effect.getState() === 'paused' ? 'Play effect' : 'Pause effect'
  status.textContent = `${selected.value} ${effect.getState()}`
})

document.getElementById('reset').addEventListener('click', () => {
  const key = selected.value
  const next = clone(DEFAULTS[key])
  const { target: _target, ...patch } = next
  effects[key].update(patch)
  configs[key] = next
  writeValues()
  status.textContent = `${key} restored to defaults`
})

document.getElementById('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(snippet.textContent)
    status.textContent = 'JavaScript example copied'
  } catch {
    status.textContent = 'Clipboard unavailable: select and copy the code manually'
    const selection = window.getSelection()
    const range = document.createRange()
    range.selectNodeContents(snippet)
    selection.removeAllRanges()
    selection.addRange(range)
  }
})

// M5: opt-in interaction and sync showcase, independent from the main control panel.
const pointerLight = createBorder({ target: '#pointer-stage', palette: 'cyber', radius: 13,
  thickness: 2, motion: 'flow', duration: 7000, glow: {blur:8,opacity:.23},
  interaction: { mode:'pointer', radius:145, intensity:.85 }
})
const hoverLight = createBackground({ target: '#hover-stage', palette: 'aurora',
  radius: 13, motion:'flow', intensity:.55,
  interaction: { mode:'hover', intensity:.8 }
})
const syncLights = ['#sync-one', '#sync-two', '#sync-three'].map(target => createLightbar({
  target, palette: 'spectrum', placement:'bottom', thickness: 2, duration: 7200,
  motion: 'flow', sync: 'm5-showcase', glow: {blur:6,opacity:.4}
}))
const m5Effects = [pointerLight, hoverLight, ...syncLights]
const pointerRadius = document.getElementById('pointer-radius')
pointerRadius.addEventListener('input', () => {
  const radius = Number(pointerRadius.value)
  pointerLight.update({ interaction: {radius} })
  document.getElementById('pointer-radius-value').textContent = `${radius}px`
})
const hoverPower = document.getElementById('hover-power')
hoverPower.addEventListener('input', () => {
  const intensity = Number(hoverPower.value)
  hoverLight.update({ interaction: {intensity} })
  document.getElementById('hover-power-value').textContent = `${Math.round(intensity*100)}%`
})
const syncToggle = document.getElementById('sync-toggle')
syncToggle.addEventListener('click', () => {
  const paused = syncLights[0].getState() === 'paused'
  for (const effect of syncLights) paused ? effect.play() : effect.pause()
  syncToggle.textContent = paused ? 'Pause synchronized bars' : 'Resume synchronized bars'
})

writeValues()
document.documentElement.dataset.rgbkunDemo = 'ready'
window.addEventListener('pagehide', () => [...Object.values(effects), ...m5Effects].forEach(effect => effect.destroy()), { once: true })
