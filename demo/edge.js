import { createLightbar } from '../dist/index.js'

const light = createLightbar({
  target: '#light-surface',
  placement: 'top',
  thickness: 1,
  palette: 'spectrum',
  interpolation: 'oklab',
  motion: 'flow',
  duration: 8000,
  glow: { direction: 'inside', extent: 120, blur: 16, opacity: .34, falloff: 1 }
})

for (const key of ['extent', 'blur', 'opacity', 'falloff']) {
  const slider = document.getElementById(key)
  const output = document.getElementById(`${key}-value`)
  slider.addEventListener('input', () => {
    const value = Number(slider.value)
    light.update({ glow: { [key]: value } })
    output.textContent = key === 'opacity' || key === 'falloff' ? `${Math.round(value * 100)}%` : `${value}px`
  })
}

window.addEventListener('pagehide', () => light.destroy(), { once: true })
