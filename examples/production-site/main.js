import { createAmbient, createLightbar, createBorder, createText } from '../../dist/index.js'

/** A complete framework-free integration. Controllers are owned by this page. */
const controllers = []
const paletteSelect = document.querySelector('#palette')
const pauseButton = document.querySelector('#motion-toggle')
let isPaused = false

function mount() {
  if (controllers.length) return
  const palette = paletteSelect.value
  // Ambient stays contained in the dark hero; the edge line belongs to the light section.
  controllers.push(createAmbient({ target: '#hero-lighting', palette: 'aurora', motion: 'drift', duration: 15000, intensity: .16, ambient: { size: 50, blur: 38 } }))
  controllers.push(createText({ target: '#hero-gradient-text', palette, motion: 'flow', duration: 9500 }))
  controllers.push(createLightbar({ target: '#header', placement: 'bottom', thickness: 1, palette, motion: 'flow', duration: 9000, intensity: .58, sync: 'page-accents' }))
  controllers.push(createLightbar({ target: '#details', placement: 'top', thickness: 1, palette, motion: 'flow', duration: 9000, sync: 'page-accents', glow: { direction: 'inside', extent: 120, blur: 16, opacity: .30, falloff: 1 } }))
  controllers.push(createBorder({ target: '#card-border', palette, thickness: 1, motion: 'flow', duration: 8500, intensity: .75 }))
  controllers.push(createBorder({ target: '#card-pointer', palette, thickness: 1, motion: 'flow', duration: 8500, interaction: { mode: 'pointer', radius: 140, intensity: .78 } }))
  controllers.push(createBorder({ target: '#card-hover', palette, thickness: 1, motion: 'flow', duration: 8500, interaction: { mode: 'hover', intensity: .68 } }))
  controllers.push(createLightbar({ target: '#contact', placement: 'top', thickness: 1, palette, duration: 9000, sync: 'page-accents', glow: { direction: 'inside', extent: 65, blur: 16, opacity: .16, falloff: 1 } }))
  if (isPaused) controllers.forEach(controller => controller.pause())
}
function teardown() {
  for (const controller of controllers.splice(0).reverse()) controller.destroy()
}

paletteSelect.addEventListener('change', () => {
  for (const controller of controllers) controller.update({ palette: paletteSelect.value })
})
pauseButton.addEventListener('click', () => {
  isPaused = !isPaused
  controllers.forEach(controller => isPaused ? controller.pause() : controller.play())
  pauseButton.textContent = isPaused ? 'Resume motion' : 'Pause motion'
  pauseButton.setAttribute('aria-pressed', String(isPaused))
})
// Restore after back-forward cache navigation rather than leaving destroyed controllers behind.
window.addEventListener('pagehide', teardown)
window.addEventListener('pageshow', event => { if (event.persisted) mount() })
mount()
// Test hook for the browser acceptance suite; not an exported package API.
window.__rgbkunExample = { get controllers() { return controllers }, mount, teardown }
