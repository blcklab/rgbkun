import { createLightbar, createBorder, createGlow, createAmbient } from '../dist/index.js'

const grid = document.querySelector('#grid')
const status = document.querySelector('#status')
const controllers = []
const pointerControllers = []
let edge = null

function report(message = 'Ready') {
  document.querySelector('#instances').textContent = String(controllers.length + pointerControllers.length + (edge ? 1 : 0))
  document.querySelector('#nodes').textContent = String(document.querySelectorAll('.rgbkun, .rgbkun *').length)
  document.querySelector('#hosts').textContent = String(document.querySelectorAll('.tile').length + (pointerControllers.length ? 1 : 0) + (edge ? 1 : 0))
  status.textContent = message
}
function destroyGrid() {
  for (const controller of controllers.splice(0)) controller.destroy()
  grid.replaceChildren()
}
function renderGrid(total) {
  destroyGrid()
  const fragment = document.createDocumentFragment()
  for (let index = 0; index < total; index++) {
    const tile = document.createElement('div')
    tile.className = 'tile'
    tile.textContent = String(index + 1).padStart(3, '0')
    fragment.appendChild(tile)
  }
  grid.appendChild(fragment)
  for (const [index, tile] of [...grid.children].entries()) {
    const shared = { target: tile, palette: ['#ff4576', '#3ee0e0', '#9c78ff'], duration: 6500 + index * 30, autoPause: true }
    let controller
    if (index % 4 === 0) controller = createLightbar({ ...shared, thickness: 1, placement: 'top' })
    else if (index % 4 === 1) controller = createBorder({ ...shared, thickness: 1 })
    else if (index % 4 === 2) controller = createGlow({ ...shared, glow: { opacity: .32, blur: 9 } })
    else controller = createAmbient({ ...shared, motion: 'drift', intensity: .25 })
    controllers.push(controller)
  }
  report(`${total} grid effects mounted`)
}
for (let index = 0; index < 8; index++) {
  pointerControllers.push(createBorder({
    target: '#pointer-stage', thickness: 1 + index * .25, palette: 'neon', motion: 'flow',
    interaction: { mode: index % 2 === 0 ? 'pointer' : 'hover', radius: 85 + index * 20, intensity: .3 },
    autoPause: true
  }))
}
edge = createLightbar({
  target: '#receiving', placement: 'top', thickness: 1, palette: 'spectrum',
  glow: { direction: 'inside', extent: 90, blur: 12, opacity: .3, falloff: 1 }
})
document.querySelector('#set-36').addEventListener('click', () => renderGrid(36))
document.querySelector('#set-120').addEventListener('click', () => renderGrid(120))
document.querySelector('#destroy').addEventListener('click', () => { destroyGrid(); report('Grid fully released') })
renderGrid(36)
document.documentElement.dataset.rgbkunM7 = 'ready'
window.__rgbkunM7 = { renderGrid, destroyGrid, controllers, pointerControllers, get edge() { return edge } }
