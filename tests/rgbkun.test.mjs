import test, { afterEach } from 'node:test'
import assert from 'node:assert/strict'
import {
  createRGB, createLightbar, createBorder, createGlow, createBackground, createAmbient, createText,
  createFlowGradient, createAmbientGradient, resolvePalette, resolveStops, palettes,
  getMotionAxis, isReverseDirection, getEffectiveDuration, getSyncDelay
} from '../dist/index.js'

class FakeStyle {
  #vars = new Map()
  #priorities = new Map()
  setProperty(name, value, priority = '') {
    this.#vars.set(name, String(value))
    this.#priorities.set(name, priority)
  }
  getPropertyValue(name) { return this.#vars.get(name) ?? '' }
  getPropertyPriority(name) { return this.#priorities.get(name) ?? '' }
  removeProperty(name) { this.#vars.delete(name); this.#priorities.delete(name) }
}

class FakeElement {
  constructor() {
    this.style = new FakeStyle()
    this.children = []
    this.attrs = new Map()
    this.parentElement = null
    this.className = ''
    this.listeners = new Map()
  }
  addEventListener(name, fn) { if (!this.listeners.has(name)) this.listeners.set(name, new Set()); this.listeners.get(name).add(fn) }
  removeEventListener(name, fn) { this.listeners.get(name)?.delete(fn) }
  dispatch(name, payload = {}) { for (const fn of this.listeners.get(name) ?? []) fn(payload) }
  getBoundingClientRect() { return { left: 20, top: 30, width: 300, height: 120, right: 320, bottom: 150 } }
  appendChild(child) { child.parentElement = this; this.children.push(child); return child }
  setAttribute(name, value) { this.attrs.set(name, value) }
  getAttribute(name) { return this.attrs.get(name) ?? null }
  removeAttribute(name) { this.attrs.delete(name) }
  remove() {
    if (!this.parentElement) return
    const siblings = this.parentElement.children
    siblings.splice(siblings.indexOf(this), 1)
    this.parentElement = null
  }
}

function browserFixture() {
  const host = new FakeElement()
  globalThis.document = {
    createElement: () => new FakeElement(),
    querySelector: (selector) => selector === '#host' ? host : null
  }
  host.ownerDocument = globalThis.document
  globalThis.getComputedStyle = (element) => ({
    position: element.style.getPropertyValue('position') || 'static',
    isolation: element.style.getPropertyValue('isolation') || 'auto'
  })
  return host
}

afterEach(() => {
  delete globalThis.document
  delete globalThis.getComputedStyle
  delete globalThis.CSS
})

test('imports without the browser and offers headless color APIs', () => {
  assert.equal(typeof createRGB, 'function')
  assert.ok(Object.isFrozen(palettes))
  assert.equal(resolvePalette('neon').length, 4)
})

test('SSR import succeeds but mount gives a useful error', () => {
  assert.throws(() => createLightbar({ target: '#host' }), /requires a browser document/)
})

test('invalid palette names, short palettes and injected fragments are rejected', () => {
  assert.throws(() => resolvePalette('invalid'), /unknown palette/)
  assert.throws(() => resolvePalette(['red']), /at least two/)
  assert.throws(() => resolvePalette(['red;', 'blue']), /invalid CSS color/)
  assert.throws(() => resolvePalette(Array(33).fill('#fff')), /at most 32/)
})

test('palette resolution returns a copy', () => {
  const resolved = resolvePalette('spectrum')
  assert.notStrictEqual(resolved, palettes.spectrum)
  assert.equal(resolved[0], palettes.spectrum[0])
})

test('generated gradients contain two continuous matching palette cycles', () => {
  const gradient = createFlowGradient(['red', 'green', 'blue'])
  assert.match(gradient, /^linear-gradient\(to right/)
  assert.match(gradient, /red 0%/)
  assert.match(gradient, /red 50%/)
  assert.match(gradient, /red 100%/)
  assert.match(createFlowGradient(['red', 'blue'], 'y'), /^linear-gradient\(to bottom/)
})

test('motion directions and speed are predictable', () => {
  assert.equal(getMotionAxis('down'), 'y')
  assert.equal(getMotionAxis('left'), 'x')
  assert.equal(isReverseDirection('right'), true)
  assert.equal(isReverseDirection('up'), false)
  assert.equal(getEffectiveDuration(8000, 2), 4000)
})

test('1px lightbar mounts with an accessible decorative root and restores host', () => {
  const host = browserFixture()
  const bar = createLightbar({ target: '#host', thickness: 1, placement: 'bottom' })
  assert.equal(host.style.getPropertyValue('position'), 'relative')
  assert.equal(host.children.length, 1)
  assert.equal(bar.element.getAttribute('aria-hidden'), 'true')
  assert.equal(bar.element.className, 'rgbkun rgbkun--line')
  assert.equal(bar.element.style.height, '1px')
  assert.equal(bar.element.style.bottom, '0')
  assert.equal(bar.element.children[1].children[0].style.animationDuration, '8000ms')
  bar.destroy()
  assert.equal(host.children.length, 0)
  assert.equal(host.style.getPropertyValue('position'), '')
  assert.equal(bar.getState(), 'destroyed')
})

test('custom palette, direction, line geometry, glow, and speed are applied', () => {
  const host = browserFixture()
  const bar = createLightbar({
    target: host, placement: 'right', thickness: 1.5, length: '80%',
    palette: ['#ff0000', '#00ccff'], speed: 2, direction: 'up',
    glow: { blur: 14, opacity: .2 }
  })
  assert.equal(bar.element.style.width, '1.5px')
  assert.equal(bar.element.style.height, '80%')
  assert.equal(bar.element.getAttribute('data-axis'), 'y')
  assert.equal(bar.element.style.getPropertyValue('--rgbkun-blur'), '14px')
  assert.equal(bar.element.style.getPropertyValue('--rgbkun-glow-opacity'), '0.2')
  assert.equal(bar.element.children[1].children[0].style.animationDuration, '4000ms')
  assert.equal(bar.element.children[1].children[0].style.animationDirection, 'normal')
  bar.destroy()
})

test('vertical placement defaults to downward motion', () => {
  const host = browserFixture()
  const bar = createLightbar({ target: host, placement: 'left' })
  assert.equal(bar.element.getAttribute('data-axis'), 'y')
  assert.equal(bar.element.children[1].children[0].style.animationDirection, 'reverse')
  bar.destroy()
})

test('border and background use the same core and different surfaces', () => {
  const host = browserFixture()
  const border = createBorder({ target: host, thickness: 3 })
  const background = createBackground({ target: host })
  assert.equal(border.element.className, 'rgbkun rgbkun--border')
  assert.equal(border.element.style.getPropertyValue('--rgbkun-thickness'), '3px')
  assert.equal(background.element.className, 'rgbkun rgbkun--background')
  assert.equal(background.element.getAttribute('data-motion'), 'breathe')
  assert.equal(host.style.getPropertyValue('isolation'), 'isolate')
  border.destroy()
  assert.equal(host.style.getPropertyValue('position'), 'relative')
  background.destroy()
  assert.equal(host.style.getPropertyValue('isolation'), '')
  assert.equal(host.style.getPropertyValue('position'), '')
})

test('standalone glow creates a blurred layer with a behind-host stacking context', () => {
  const host = browserFixture()
  const glow = createGlow({ target: host, glow: { blur: 24, opacity: .4 } })
  assert.equal(glow.element.children[0].style.display, 'block')
  assert.equal(glow.element.children[1].style.display, 'none')
  assert.equal(glow.element.style.zIndex, '-1')
  assert.equal(glow.element.style.getPropertyValue('--rgbkun-blur'), '24px')
  glow.destroy()
})

test('pause, play, static, and idempotent destroy work', () => {
  const host = browserFixture()
  const bar = createRGB({ target: host, motion: 'static' })
  assert.equal(bar.element.getAttribute('data-motion'), 'static')
  bar.pause()
  assert.equal(bar.getState(), 'paused')
  assert.equal(bar.element.getAttribute('data-paused'), 'true')
  bar.update({ palette: 'sunset' })
  assert.equal(bar.element.getAttribute('data-paused'), 'true')
  bar.play()
  assert.equal(bar.element.getAttribute('data-paused'), 'false')
  bar.destroy()
  bar.destroy()
  assert.throws(() => bar.play(), /destroyed/)
  assert.throws(() => bar.update({ thickness: 4 }), /destroyed/)
})

test('updates merge glow options without recreating the mounted DOM', () => {
  const host = browserFixture()
  const bar = createLightbar({ target: host, glow: { blur: 9, opacity: .2 } })
  const root = bar.element
  const color = root.children[1].children[0]
  bar.update({ glow: { opacity: .8 }, speed: 2 })
  assert.equal(bar.element, root)
  assert.equal(root.children[1].children[0], color)
  assert.equal(root.style.getPropertyValue('--rgbkun-blur'), '9px')
  assert.equal(root.style.getPropertyValue('--rgbkun-glow-opacity'), '0.8')
  assert.equal(color.style.animationDuration, '4000ms')
  bar.destroy()
})

test('invalid updates do not modify running effect', () => {
  const host = browserFixture()
  const bar = createLightbar({ target: host, thickness: 2 })
  assert.throws(() => bar.update({ thickness: -1 }), /thickness/)
  assert.equal(bar.element.style.height, '2px')
  assert.equal(bar.getState(), 'playing')
  assert.throws(() => bar.update({ speed: Number.NaN }), /speed/)
  bar.destroy()
})

test('invalid options and missing targets do not mutate the host', () => {
  const host = browserFixture()
  assert.throws(() => createLightbar({ target: host, motion: 'explode' }), /invalid motion/)
  assert.throws(() => createLightbar({ target: '#missing' }), /target must/)
  assert.throws(() => createLightbar({ target: host, glow: { opacity: 2 } }), /glow.opacity/)
  assert.equal(host.children.length, 0)
  assert.equal(host.style.getPropertyValue('position'), '')
})

test('multiple effects share temporary host styling safely', () => {
  const host = browserFixture()
  const first = createLightbar({ target: host })
  const second = createBorder({ target: host })
  first.destroy()
  assert.equal(host.style.getPropertyValue('position'), 'relative')
  assert.equal(host.children.length, 1)
  second.destroy()
  assert.equal(host.style.getPropertyValue('position'), '')
})

test('original inline position/isolation are retained', () => {
  const host = browserFixture()
  host.style.setProperty('position', 'absolute')
  host.style.setProperty('isolation', 'isolate')
  const glow = createGlow({ target: host })
  glow.destroy()
  assert.equal(host.style.getPropertyValue('position'), 'absolute')
  assert.equal(host.style.getPropertyValue('isolation'), 'isolate')
})

test('host style changes by user are not overwritten on destroy', () => {
  const host = browserFixture()
  const glow = createGlow({ target: host })
  host.style.setProperty('position', 'sticky')
  host.style.setProperty('isolation', 'auto')
  glow.destroy()
  assert.equal(host.style.getPropertyValue('position'), 'sticky')
  assert.equal(host.style.getPropertyValue('isolation'), 'auto')
})

test('vanilla JavaScript cannot change the target or surface through update', () => {
  const host = browserFixture()
  const bar = createLightbar({ target: host })
  assert.throws(() => bar.update({ surface: 'glow' }), /cannot change target or surface/)
  assert.throws(() => bar.update({ target: '#missing' }), /cannot change target or surface/)
  assert.throws(() => bar.update(null), /must be an options object/)
  assert.equal(bar.element.className, 'rgbkun rgbkun--line')
  bar.destroy()
})

test('two ambient effects keep isolation until both are destroyed', () => {
  const host = browserFixture()
  const bg = createBackground({ target: host })
  const glow = createGlow({ target: host })
  bg.destroy()
  assert.equal(host.style.getPropertyValue('isolation'), 'isolate')
  glow.destroy()
  assert.equal(host.style.getPropertyValue('isolation'), '')
})

test('package self-exports resolve to dependency-free color and motion helpers', async () => {
  const color = await import('@blcklab/rgbkun/color')
  const motion = await import('@blcklab/rgbkun/motion')
  const core = await import('@blcklab/rgbkun/core')
  assert.equal(typeof color.createFlowGradient, 'function')
  assert.equal(typeof motion.getMotionAxis, 'function')
  assert.equal(typeof core.createRGB, 'function')
})


test('M2: internal layers own critical absolute positioning against generic span styles', () => {
  const host = browserFixture()
  const border = createBorder({ target: host, thickness: 1 })
  for (const part of [border.element, ...border.element.children, ...border.element.children.map(x => x.children[0])]) {
    assert.equal(part.style.position, 'absolute')
    assert.equal(part.style.pointerEvents, 'none')
    assert.equal(part.style.boxSizing, 'border-box')
  }
  assert.equal(border.element.style.inset, '0')
  border.destroy()
})

test('M2: partial lightbars support center/end alignment without layout changes', () => {
  const host = browserFixture()
  const bar = createLightbar({ target: host, length: '50%', placement: 'top', align: 'center' })
  assert.equal(bar.element.style.left, '50%')
  assert.equal(bar.element.style.transform, 'translateX(-50%)')
  assert.equal(bar.element.style.width, '50%')
  bar.update({ align: 'end' })
  assert.equal(bar.element.style.right, '0')
  assert.equal(bar.element.style.left, '')
  assert.equal(bar.element.style.transform, '')
  bar.update({ placement: 'left', align: 'center' })
  assert.equal(bar.element.style.top, '50%')
  assert.equal(bar.element.style.transform, 'translateY(-50%)')
  assert.equal(bar.element.style.height, '50%')
  bar.destroy()
})

test('M2: gradient colors resize when changing between horizontal and vertical motion', () => {
  const host = browserFixture()
  const bar = createLightbar({ target: host, direction: 'right' })
  const color = bar.element.children[1].children[0]
  assert.equal(color.style.width, '200%')
  assert.equal(color.style.height, '100%')
  bar.update({ direction: 'up' })
  assert.equal(color.style.width, '100%')
  assert.equal(color.style.height, '200%')
  assert.equal(bar.element.getAttribute('data-axis'), 'y')
  bar.destroy()
})

test('M2: autoPause/align options reject non-boolean and unknown values', () => {
  const host = browserFixture()
  assert.throws(() => createLightbar({ target: host, autoPause: 'yes' }), /autoPause/)
  assert.throws(() => createLightbar({ target: host, align: 'middle' }), /invalid align/)
  assert.equal(host.children.length, 0)
})

function visibilityFixture() {
  const host = browserFixture()
  const doc = globalThis.document
  const listeners = new Map()
  const observers = []
  let disconnects = 0
  class MockObserver {
    constructor(callback) { this.callback = callback; this.observed = new Set(); observers.push(this) }
    observe(target) { this.observed.add(target) }
    unobserve(target) { this.observed.delete(target) }
    disconnect() { this.observed.clear(); disconnects++ }
    emit(target, visible) { this.callback([{ target, isIntersecting: visible, intersectionRatio: visible ? 1 : 0 }]) }
  }
  doc.defaultView = { IntersectionObserver: MockObserver }
  doc.visibilityState = 'visible'
  doc.addEventListener = (name, callback) => { listeners.set(name, callback) }
  doc.removeEventListener = (name, callback) => { if (listeners.get(name) === callback) listeners.delete(name) }
  return {
    host, doc, observers, listeners,
    get disconnects() { return disconnects },
    setHidden(hidden) {
      doc.visibilityState = hidden ? 'hidden' : 'visible'
      listeners.get('visibilitychange')?.()
    }
  }
}

test('M2: one visibility observer is shared, with full listener and observer cleanup', () => {
  const fixture = visibilityFixture()
  const first = createLightbar({ target: fixture.host })
  const second = createBorder({ target: fixture.host })
  assert.equal(fixture.observers.length, 1)
  assert.equal(fixture.observers[0].observed.size, 1)
  assert.equal(fixture.listeners.size, 1)
  fixture.observers[0].emit(fixture.host, false)
  assert.equal(first.element.getAttribute('data-paused'), 'true')
  assert.equal(second.element.getAttribute('data-paused'), 'true')
  fixture.observers[0].emit(fixture.host, true)
  assert.equal(first.element.getAttribute('data-paused'), 'false')
  fixture.setHidden(true)
  assert.equal(first.element.getAttribute('data-paused'), 'true')
  assert.equal(second.element.getAttribute('data-paused'), 'true')
  assert.equal(first.getState(), 'playing') // user-requested state stays separate
  first.destroy()
  assert.equal(fixture.observers[0].observed.size, 1)
  fixture.setHidden(false)
  assert.equal(second.element.getAttribute('data-paused'), 'false')
  second.destroy()
  assert.equal(fixture.observers[0].observed.size, 0)
  assert.equal(fixture.disconnects, 1)
  assert.equal(fixture.listeners.size, 0)
})

test('M2: manual pause is authoritative even when visibility resumes', () => {
  const fixture = visibilityFixture()
  const effect = createLightbar({ target: fixture.host })
  effect.pause()
  fixture.setHidden(true)
  fixture.setHidden(false)
  assert.equal(effect.element.getAttribute('data-paused'), 'true')
  assert.equal(effect.getState(), 'paused')
  effect.play()
  assert.equal(effect.element.getAttribute('data-paused'), 'false')
  effect.destroy()
})

test('M2: autoPause can be disabled and re-enabled dynamically', () => {
  const fixture = visibilityFixture()
  const effect = createLightbar({ target: fixture.host, autoPause: false })
  assert.equal(fixture.observers.length, 0)
  fixture.setHidden(true)
  assert.equal(effect.element.getAttribute('data-paused'), 'false')
  effect.update({ autoPause: true })
  assert.equal(fixture.observers.length, 1)
  assert.equal(effect.element.getAttribute('data-paused'), 'true')
  effect.update({ autoPause: false })
  assert.equal(fixture.listeners.size, 0)
  assert.equal(effect.element.getAttribute('data-paused'), 'false')
  effect.destroy()
})

test('M2: styles owned by host are left intact after repeated full cycles', () => {
  const fixture = visibilityFixture()
  fixture.host.style.setProperty('position', 'static')
  const effects = Array.from({ length: 6 }, (_, i) =>
    i % 2 ? createGlow({ target: fixture.host }) : createLightbar({ target: fixture.host }))
  assert.equal(fixture.observers.length, 1)
  for (const effect of effects.reverse()) effect.destroy()
  assert.equal(fixture.host.style.getPropertyValue('position'), 'static')
  assert.equal(fixture.host.style.getPropertyValue('isolation'), '')
  assert.equal(fixture.host.children.length, 0)
  assert.equal(fixture.listeners.size, 0)
})

test('M3: public effects subpath works without an installed framework adapter', async () => {
  const effects = await import('@blcklab/rgbkun/effects')
  for (const fn of ['createLightbar', 'createBorder', 'createGlow', 'createBackground']) {
    assert.equal(typeof effects[fn], 'function')
  }
  const host = browserFixture()
  const bar = effects.createLightbar({ target: host, thickness: 0.5, palette: 'pastel' })
  assert.equal(bar.element.style.height, '0.5px')
  bar.destroy()
  assert.equal(host.children.length, 0)
})

// M4: advanced edge lighting and color customization are public core features.
test('M4: expanded palettes and gradient interpolation modes are predictable', () => {
  for (const preset of ['cyber', 'ocean', 'ember', 'ice']) assert.ok(resolvePalette(preset).length >= 3)
  assert.match(createFlowGradient(['red', 'blue'], 'x', 'oklab'), /linear-gradient\(to right in oklab,/)
  assert.match(createFlowGradient(['red', 'blue'], 'y', 'oklch'), /linear-gradient\(to bottom in oklch,/)
  assert.throws(() => createFlowGradient(['red', 'blue'], 'x', 'broken'), /unsupported gradient interpolation/)
})

test('M4: inside glow resolves to a real physical direction for every edge', () => {
  const host = browserFixture()
  for (const [placement, expected] of [['top', 'down'], ['bottom', 'up'], ['left', 'right'], ['right', 'left']]) {
    const bar = createLightbar({ target: host, placement, glow: { direction: 'inside', spread: 60 } })
    const projector = bar.element.children[2]
    assert.equal(projector.style.display, 'block')
    if (expected === 'down') assert.equal(projector.style.top, '0')
    if (expected === 'up') assert.equal(projector.style.bottom, '0')
    if (expected === 'right') assert.equal(projector.style.left, '0')
    if (expected === 'left') assert.equal(projector.style.right, '0')
    assert.ok(projector.style.getPropertyValue('--rgbkun-projection-mask').includes('transparent'))
    bar.destroy()
  }
  assert.equal(host.children.length, 0)
})

test('M4: directional underglow illuminates the interior, not a symmetric halo', () => {
  const host = browserFixture()
  const bar = createLightbar({target: host, thickness: 1, placement: 'top', glow: {
    direction: 'inside', spread: 80, falloff: .75, blur: 10, opacity: .35, blendMode: 'screen'
  }})
  const [halo, solid, projection] = bar.element.children
  assert.equal(halo.style.display, 'none')
  assert.equal(solid.style.display, 'block')
  assert.equal(projection.style.display, 'block')
  assert.equal(projection.style.height, '80px')
  assert.equal(projection.style.top, '0')
  assert.equal(projection.style.opacity, '0.35')
  assert.equal(projection.style.mixBlendMode, 'screen')
  assert.equal(projection.children[0].style.filter, 'blur(10px)')
  const mask = projection.style.getPropertyValue('--rgbkun-projection-mask')
  assert.match(mask, /transparent 100%/)
  assert.match(mask, /25%/) // falloff .75 means fade starts after the first 25%
  bar.destroy()
})

test('M4: projected glow switches direction, updates spread, and returns to M3 halo without remount', () => {
  const host = browserFixture()
  const bar = createLightbar({target: host, placement: 'top', glow: {direction:'inside',spread:48}})
  const root = bar.element
  const projector = root.children[2]
  bar.update({ glow: {direction: 'outside', spread: 32} })
  assert.equal(bar.element, root)
  assert.equal(root.children[2], projector)
  assert.equal(projector.style.bottom, '0')
  assert.equal(projector.style.height, '32px')
  bar.update({ glow: {direction: 'both'} })
  assert.equal(projector.style.display, 'none')
  assert.equal(root.children[0].style.display, 'block')
  bar.update({ glow: false })
  assert.equal(root.children[0].style.display, 'none')
  assert.equal(projector.style.display, 'none')
  bar.destroy()
})

test('M4: left and right physical projections size horizontally and respond to updates', () => {
  const host = browserFixture()
  const bar = createLightbar({target: host, placement:'right', glow:{direction:'left',spread:44}})
  const projection = bar.element.children[2]
  assert.equal(projection.style.width, '44px')
  assert.equal(projection.style.right, '0')
  assert.equal(projection.style.height, '100%')
  bar.update({ glow: {direction: 'right', spread: 88} })
  assert.equal(projection.style.width, '88px')
  assert.equal(projection.style.right, '')
  assert.equal(projection.style.left, '0')
  bar.destroy()
})

test('M4: wave motion uses two continuous animations with duration and direction controls', () => {
  const host = browserFixture()
  const bar = createLightbar({target: host, motion:'wave', duration: 5000, speed:2, direction:'right'})
  const color = bar.element.children[1].children[0]
  assert.equal(bar.element.getAttribute('data-motion'), 'wave')
  assert.equal(color.style.animationDuration, '2500ms, 1250ms')
  assert.equal(color.style.animationDirection, 'reverse, normal')
  bar.update({ direction:'left', speed:1 })
  assert.equal(color.style.animationDirection, 'normal, normal')
  assert.equal(color.style.animationDuration, '5000ms, 2500ms')
  bar.destroy()
})

test('M4: corner radius and interpolation update in place', () => {
  const host = browserFixture()
  globalThis.CSS = {supports: () => true}
  const border = createBorder({target:host, radius:16, interpolation:'oklch', palette:'cyber'})
  const color = border.element.children[1].children[0]
  assert.equal(border.element.style.borderRadius, '16px')
  assert.match(color.style.backgroundImage, /in oklch/)
  border.update({radius:0, interpolation:'oklab', palette:'ice'})
  assert.equal(border.element.style.borderRadius, '0px')
  assert.match(color.style.backgroundImage, /in oklab/)
  border.destroy()
  delete globalThis.CSS
})

test('M4: unsupported browser interpolation gracefully falls back to sRGB', () => {
  const host = browserFixture()
  globalThis.CSS = {supports: (property) => property === 'color'}
  const bar = createLightbar({target:host, interpolation:'oklch'})
  const gradient = bar.element.children[1].children[0].style.backgroundImage
  assert.match(gradient, /^linear-gradient\(to right,/)
  bar.destroy()
  delete globalThis.CSS
})

test('M4: out-of-range advanced options cannot corrupt a mounted effect', () => {
  const host = browserFixture()
  const bar = createLightbar({target:host, thickness:1, glow:{direction:'inside',spread:45}})
  for (const invalid of [
    {radius:-1}, {radius:Infinity}, {interpolation:'rainbow'}, {motion:'flicker'},
    {glow:{direction:'around'}}, {glow:{spread:257}}, {glow:{spread:-1}},
    {glow:{falloff:0}}, {glow:{falloff:2}}, {glow:{blendMode:'illegal'}}
  ]) assert.throws(() => bar.update(invalid))
  assert.equal(bar.element.style.height, '1px')
  assert.equal(bar.element.children[2].style.height, '45px')
  bar.destroy()
})

test('M4: glow-only surface supports projected light without solid track', () => {
  const host = browserFixture()
  const glow = createGlow({target:host, glow:{direction:'down',spread:60,blur:8}})
  assert.equal(glow.element.children[0].style.display, 'none')
  assert.equal(glow.element.children[1].style.display, 'none')
  assert.equal(glow.element.children[2].style.display, 'block')
  glow.destroy()
  assert.equal(host.children.length, 0)
})

// M5: opt-in interactive lighting, shared phase, and lifecycle guarantees.
test('M5: pointer glow follows pointer events without any permanent animation loop', () => {
  const host = browserFixture()
  const effect = createBorder({ target: host, interaction: { mode: 'pointer', radius: 100, intensity: .8 }, autoPause: false })
  assert.equal(effect.element.getAttribute('data-interaction'), 'pointer')
  assert.equal(effect.element.children[3].style.display, 'block')
  assert.equal(host.listeners.get('pointermove').size, 1)
  host.dispatch('pointerenter', { clientX: 64, clientY: 80 })
  assert.equal(effect.element.getAttribute('data-interaction-active'), 'true')
  assert.equal(effect.element.style.getPropertyValue('--rgbkun-pointer-x'), '44px')
  assert.equal(effect.element.style.getPropertyValue('--rgbkun-pointer-y'), '50px')
  host.dispatch('pointermove', { clientX: 100, clientY: 120 })
  assert.equal(effect.element.style.getPropertyValue('--rgbkun-pointer-x'), '80px')
  host.dispatch('pointerleave')
  assert.equal(effect.element.getAttribute('data-interaction-active'), 'false')
  effect.destroy()
  assert.equal(host.listeners.get('pointermove').size, 0)
  assert.equal(host.children.length, 0)
})

test('M5: hover lights can be toggled, updated, and removed without remounting', () => {
  const host = browserFixture()
  const effect = createLightbar({ target: host, interaction: { mode: 'hover', intensity: .5 }, autoPause: false })
  const root = effect.element
  host.dispatch('pointerenter')
  assert.equal(root.getAttribute('data-interaction-active'), 'true')
  effect.update({ interaction: { intensity: .9 } })
  assert.equal(root.getAttribute('data-interaction-active'), 'true') // live updates preserve hover
  assert.equal(root.style.getPropertyValue('--rgbkun-interaction-opacity'), '0.9')
  assert.equal(root.getAttribute('data-interaction'), 'hover')
  effect.update({ interaction: { mode: 'pointer', radius: 200 } })
  assert.equal(root.style.getPropertyValue('--rgbkun-interaction-radius'), '200px')
  host.dispatch('pointerenter', { clientX: 40, clientY: 40 })
  assert.equal(root.style.getPropertyValue('--rgbkun-pointer-x'), '20px')
  effect.update({ interaction: false })
  assert.equal(root.children.length, 3)
  assert.equal(root.getAttribute('data-interaction-active'), 'false')
  assert.equal(host.listeners.get('pointermove').size, 0)
  effect.update({ interaction: { mode: 'hover' } })
  assert.equal(host.listeners.get('pointermove').size, 1)
  effect.destroy()
  assert.equal(host.listeners.get('pointerenter').size, 0)
})

test('M5: interactive pointer updates are coalesced per frame and cancelled on destroy', () => {
  const host = browserFixture()
  const callbacks = new Map()
  let id = 0
  globalThis.document.defaultView = {
    requestAnimationFrame(fn) { callbacks.set(++id, fn); return id },
    cancelAnimationFrame(value) { callbacks.delete(value) },
    getComputedStyle: globalThis.getComputedStyle,
    performance
  }
  const effect = createBorder({ target: host, interaction: { mode: 'pointer' }, autoPause: false })
  host.dispatch('pointerenter', { clientX: 30, clientY: 40 })
  host.dispatch('pointermove', { clientX: 40, clientY: 50 })
  host.dispatch('pointermove', { clientX: 50, clientY: 60 })
  assert.equal(callbacks.size, 1)
  for (const fn of callbacks.values()) fn()
  callbacks.clear()
  assert.equal(effect.element.style.getPropertyValue('--rgbkun-pointer-x'), '30px')
  host.dispatch('pointermove', { clientX: 60, clientY: 70 })
  assert.equal(callbacks.size, 1)
  effect.destroy()
  assert.equal(callbacks.size, 0)
  assert.equal(host.listeners.get('pointermove').size, 0)
})

test('M5: groups share an epoch, while late joiners align via negative animation delay', async () => {
  const host = browserFixture()
  const first = createLightbar({ target: host, sync: 'hero', duration: 8000, autoPause: false })
  await new Promise(resolve => setTimeout(resolve, 35))
  const second = createBorder({ target: host, sync: { group: 'hero' }, duration: 8000, autoPause: false })
  const delay1 = Number.parseFloat(first.element.children[1].children[0].style.animationDelay)
  const delay2 = Number.parseFloat(second.element.children[1].children[0].style.animationDelay)
  assert.ok(delay2 < delay1 - 25, `expected late join to seek forward: first=${delay1}, second=${delay2}`)
  assert.equal(getSyncDelay(100, 8000, 0, 1100), -1000)
  assert.equal(getSyncDelay(100, 8000, .25, 1100), -3000)
  assert.equal(getSyncDelay(100, 8000, .25, 7100), -1000)
  second.update({ sync: { offset: .5 } })
  assert.ok(Number.parseFloat(second.element.children[1].children[0].style.animationDelay) < -4000)
  first.destroy()
  second.destroy()
})

test('M5: sync group can be replaced or removed; manual resume resynchronizes', async () => {
  const host = browserFixture()
  const effect = createLightbar({ target: host, sync: 'alpha', autoPause: false })
  assert.equal(effect.element.children[1].children[0].style.animationDelay.endsWith('ms'), true)
  effect.update({ sync: { offset: .1 } }) // partial patch works when group began as a string
  assert.ok(Number.parseFloat(effect.element.children[1].children[0].style.animationDelay) < -799)
  effect.update({ sync: { group: 'beta', offset: .25 } })
  assert.ok(Number.parseFloat(effect.element.children[1].children[0].style.animationDelay) < -1999)
  effect.pause()
  await new Promise(resolve => setTimeout(resolve, 20))
  effect.play()
  assert.ok(Number.parseFloat(effect.element.children[1].children[0].style.animationDelay) < -2005)
  effect.update({ sync: false })
  assert.equal(effect.element.children[1].children[0].style.animationDelay, '0ms')
  effect.destroy()
})

test('M5: invalid interaction and sync updates are atomic and do not leak listeners', () => {
  const host = browserFixture()
  const effect = createBorder({ target: host, interaction: { mode: 'pointer', radius: 120 }, sync: 'cards', autoPause: false })
  for (const invalid of [
    { interaction: { mode: 'rainbow' } }, { interaction: { radius: -1 } },
    { interaction: { intensity: 2 } }, { sync: 'bad group!' },
    { sync: { offset: 1 } }, { sync: { group: '__' } }
  ]) assert.throws(() => effect.update(invalid))
  assert.equal(effect.element.style.getPropertyValue('--rgbkun-interaction-radius'), '120px')
  assert.equal(host.listeners.get('pointermove').size, 1)
  effect.destroy()
  assert.equal(host.listeners.get('pointermove').size, 0)
})

test('M5: ordinary default lightbars require no host input listeners', () => {
  const host = browserFixture()
  const effect = createLightbar({ target: host, thickness: 1, autoPause: false })
  assert.equal(host.listeners.size, 0)
  assert.equal(effect.element.children.length, 3)
  effect.destroy()
})

// M5.1: named extent and natural, edge-free directional underglow.
test('M5.1: extent controls projected depth and ends smoothly transparent', () => {
  const host = browserFixture()
  const bar = createLightbar({ target: host, placement: 'top', glow: {
    direction: 'inside', extent: 120, blur: 15, opacity: .38, falloff: 1
  } })
  const projection = bar.element.children[2]
  assert.equal(projection.style.height, '120px')
  const mask = projection.style.getPropertyValue('--rgbkun-projection-mask')
  assert.match(mask, /^linear-gradient\(to bottom,/) 
  assert.match(mask, /transparent 100%\)$/)
  const sampleAlphas = [...mask.matchAll(/rgba\(0,0,0,([\d.]+)\) (?:[\d.]+)%/g)].map(m => Number(m[1]))
  assert.ok(sampleAlphas.length >= 8, mask)
  assert.ok(sampleAlphas.every((v, i) => i === 0 || v <= sampleAlphas[i - 1]))
  assert.ok(sampleAlphas.at(-1) < .05, 'the final pre-edge sample should be near transparent')
  bar.destroy()
})

test('M5.1: legacy spread and new extent can override each other through updates', () => {
  const host = browserFixture()
  const bar = createLightbar({ target: host, glow: { direction: 'inside', spread: 40 } })
  const projection = bar.element.children[2]
  assert.equal(projection.style.height, '40px')
  bar.update({ glow: { extent: 180 } })
  assert.equal(projection.style.height, '180px')
  bar.update({ glow: { spread: 56 } })
  assert.equal(projection.style.height, '56px')
  bar.update({ glow: { spread: 35, extent: 120 } })
  assert.equal(projection.style.height, '120px')
  bar.update({ glow: { blur: 18 } })
  assert.equal(projection.style.height, '120px')
  assert.equal(projection.children[0].style.filter, 'blur(18px)')
  bar.destroy()
})

test('M5.1: projected masks fade on the correct physical edge', () => {
  const host = browserFixture()
  for (const [placement, gradientDirection, sizeDimension] of [
    ['top', 'bottom', 'height'], ['bottom', 'top', 'height'],
    ['left', 'right', 'width'], ['right', 'left', 'width']
  ]) {
    const bar = createLightbar({ target: host, placement, glow: { direction: 'inside', extent: 90, falloff: .65 } })
    const projection = bar.element.children[2]
    assert.equal(projection.style[sizeDimension], '90px')
    const mask = projection.style.getPropertyValue('--rgbkun-projection-mask')
    assert.ok(mask.startsWith(`linear-gradient(to ${gradientDirection},`))
    assert.match(mask, /transparent 100%\)$/)
    bar.destroy()
  }
})

test('M5.1: invalid glow extent fails atomically and legacy range is preserved', () => {
  const host = browserFixture()
  const bar = createLightbar({ target: host, glow: { direction: 'inside', extent: 80 } })
  const root = bar.element
  for (const invalid of [
    { glow: { extent: -1 } }, { glow: { extent: 2049 } },
    { glow: { extent: Number.NaN } }, { glow: { spread: 257 } },
    { glow: { spread: -1 } }
  ]) assert.throws(() => bar.update(invalid))
  assert.equal(bar.element, root)
  assert.equal(root.children[2].style.height, '80px')
  bar.update({ glow: { extent: 0 } })
  assert.equal(root.children[2].style.display, 'none')
  bar.destroy()
})


test('M6: explicit weighted positions map to two identical gradient cycles', () => {
  const colors = [{ color: 'red', position: 0 }, { color: 'blue', position: 20 }, { color: 'lime', position: 73 }]
  assert.deepEqual(resolveStops(colors), colors)
  assert.deepEqual(resolvePalette(colors), ['red', 'blue', 'lime'])
  const gradient = createFlowGradient(colors)
  assert.match(gradient, /red 0%/)
  assert.match(gradient, /blue 10%/)
  assert.match(gradient, /lime 36.5%/)
  assert.match(gradient, /red 50%/)
  assert.match(gradient, /blue 60%/)
  assert.match(gradient, /lime 86.5%/)
  assert.match(gradient, /red 100%/)
})

test('M6: invalid weighted stops and mixed palettes are rejected before mounting', () => {
  const invalid = [
    [{ color: 'red', position: 1 }, { color: 'blue', position: 70 }],
    [{ color: 'red', position: 0 }, { color: 'blue', position: 0 }],
    [{ color: 'red', position: 0 }, { color: 'blue', position: 100 }],
    [{ color: 'red', position: 0 }, { color: 'blue', position: Number.NaN }],
    [{ color: 'red', position: 0 }, { color: 'blue;', position: 25 }],
    ['red', { color: 'blue', position: 50 }],
    [{ color: 'red', position: 0 }, null]
  ]
  for (const palette of invalid) assert.throws(() => resolveStops(palette))
  const host = browserFixture()
  assert.throws(() => createLightbar({ target: host, palette: invalid[1] }), /positions/)
  assert.equal(host.children.length, 0)
})

test('M6: weighted stops update in place and keep exact color repetition', () => {
  const host = browserFixture()
  const light = createLightbar({ target: host, palette: [{ color: 'red', position: 0 }, { color: 'blue', position: 25 }] })
  const track = light.element.children[1].children[0]
  assert.match(track.style.backgroundImage, /blue 12.5%/)
  light.update({ palette: [{ color: 'lime', position: 0 }, { color: 'magenta', position: 60 }] })
  assert.equal(track, light.element.children[1].children[0])
  assert.match(track.style.backgroundImage, /magenta 30%/)
  light.destroy()
})

test('M6: ambient light fields are opt-in, radial, and update dynamically', () => {
  const host = browserFixture()
  const ambient = createAmbient({ target: host, palette: 'aurora', ambient: { size: 32, blur: 12 } })
  const root = ambient.element
  const track = root.children[1].children[0]
  assert.equal(root.className, 'rgbkun rgbkun--ambient')
  assert.equal(root.getAttribute('data-motion'), 'drift')
  assert.equal(host.style.getPropertyValue('isolation'), 'isolate')
  assert.match(track.style.backgroundImage, /^radial-gradient/)
  assert.equal(track.style.filter, 'blur(12px)')
  ambient.update({ ambient: { blur: 28 } })
  assert.equal(track.style.filter, 'blur(28px)')
  assert.match(track.style.backgroundImage, /ellipse 16% 32%/)
  ambient.update({ ambient: { size: 65 }, motion: 'flow' })
  assert.match(track.style.backgroundImage, /ellipse 32.5% 65%/)
  ambient.destroy()
  assert.equal(host.children.length, 0)
  assert.equal(host.style.getPropertyValue('isolation'), '')
  assert.throws(() => createAmbient({ target: host, ambient: { size: 200 } }), /ambient.size/)
  assert.throws(() => createAmbientGradient(['red', 'blue'], 0), /ambient.size/)
})

test('M6: text styling is reversible, has no extra DOM, and rejects duplicate owners', () => {
  const host = browserFixture()
  host.style.setProperty('color', 'rebeccapurple')
  host.style.setProperty('background-image', 'linear-gradient(white, black)')
  host.style.setProperty('opacity', '.8')
  const text = createText({ target: host, palette: 'neon', motion: 'drift', autoPause: false })
  assert.equal(text.element, host)
  assert.equal(host.children.length, 0)
  assert.equal(host.style.getPropertyValue('color'), 'transparent')
  assert.equal(host.style.getPropertyValue('background-clip'), 'text')
  assert.equal(host.style.getPropertyValue('animation-name'), 'rgbkun-text-drift-x')
  assert.match(host.style.getPropertyValue('background-image'), /linear-gradient/)
  assert.throws(() => createText({ target: host }), /only one text effect/)
  text.update({ motion: 'flow', speed: 2 })
  assert.equal(host.style.getPropertyValue('animation-name'), 'rgbkun-text-flow-x')
  text.pause()
  assert.equal(host.style.getPropertyValue('animation-play-state'), 'paused')
  text.play()
  assert.equal(host.style.getPropertyValue('animation-play-state'), 'running')
  text.destroy()
  assert.equal(host.style.getPropertyValue('color'), 'rebeccapurple')
  assert.equal(host.style.getPropertyValue('opacity'), '.8')
  assert.equal(host.style.getPropertyValue('background-image'), 'linear-gradient(white, black)')
  assert.equal(host.getAttribute('data-rgbkun-text'), null)
  assert.equal(host.style.getPropertyValue('animation-name'), '')
  createText({ target: host }).destroy()
})

test('M6: text cannot silently add unsupported pointer/glow overlays', () => {
  const host = browserFixture()
  assert.throws(() => createText({ target: host, glow: true }), /does not support glow/)
  assert.throws(() => createText({ target: host, interaction: { mode: 'pointer' } }), /does not support pointer/)
  assert.equal(host.children.length, 0)
})

test('M6: text teardown preserves user-modified inline properties', () => {
  const host = browserFixture()
  const text = createText({ target: host, autoPause: false })
  host.style.setProperty('color', '#123456')
  text.destroy()
  assert.equal(host.style.getPropertyValue('color'), '#123456')
})


test('M6: ambient palette count is limited before it creates expensive paint layers', () => {
  const host = browserFixture()
  const big = Array.from({length:11}, (_, i) => `rgb(${i * 10}, 0, 100)`)
  assert.throws(() => createAmbient({ target: host, palette: big }), /at most 10/)
  assert.throws(() => createAmbientGradient(big), /at most 10/)
  assert.equal(host.children.length, 0)
})

// M7: scalability, browser feature isolation and cheap stationary effects.
test('M7: 24 interactive effects on one host share a single pointer listener set and one scheduled frame', () => {
  const host = browserFixture()
  const callbacks = new Map()
  let nextId = 0
  globalThis.document.defaultView = {
    getComputedStyle: globalThis.getComputedStyle,
    performance,
    requestAnimationFrame(callback) { const id = ++nextId; callbacks.set(id, callback); return id },
    cancelAnimationFrame(id) { callbacks.delete(id) }
  }
  const effects = Array.from({ length: 24 }, (_, index) => createBorder({
    target: host, autoPause: false, interaction: { mode: index % 3 === 0 ? 'hover' : 'pointer' }
  }))
  for (const name of ['pointermove', 'pointerenter', 'pointerleave', 'pointercancel']) {
    assert.equal(host.listeners.get(name).size, 1, name)
  }
  host.dispatch('pointerenter', { clientX: 44, clientY: 72 })
  host.dispatch('pointermove', { clientX: 58, clientY: 91 })
  host.dispatch('pointermove', { clientX: 100, clientY: 130 })
  assert.equal(callbacks.size, 1, 'one frame is shared by all effects')
  for (const callback of callbacks.values()) callback()
  callbacks.clear()
  for (let index = 0; index < effects.length; index++) {
    const root = effects[index].element
    assert.equal(root.getAttribute('data-interaction-active'), 'true')
    if (index % 3 !== 0) {
      assert.equal(root.style.getPropertyValue('--rgbkun-pointer-x'), '80px')
      assert.equal(root.style.getPropertyValue('--rgbkun-pointer-y'), '100px')
    }
  }
  for (const effect of effects.slice(0, 23)) effect.destroy()
  assert.equal(host.listeners.get('pointermove').size, 1, 'remaining instance still works')
  host.dispatch('pointermove', { clientX: 55, clientY: 90 })
  assert.equal(callbacks.size, 1)
  effects[23].destroy()
  assert.equal(callbacks.size, 0, 'pending shared frame cancelled after last owner')
  assert.equal(host.listeners.get('pointermove').size, 0)
  assert.equal(host.listeners.get('pointerenter').size, 0)
  assert.equal(host.children.length, 0)
})

test('M7: disabling one pointer effect never stops a sibling and mode updates remain independent', () => {
  const host = browserFixture()
  const a = createBorder({ target: host, autoPause: false, interaction: { mode: 'pointer' } })
  const b = createBorder({ target: host, autoPause: false, interaction: { mode: 'hover' } })
  host.dispatch('pointerenter', { clientX: 40, clientY: 50 })
  assert.equal(a.element.getAttribute('data-interaction-active'), 'true')
  assert.equal(b.element.getAttribute('data-interaction-active'), 'true')
  a.update({ interaction: false })
  assert.equal(a.element.getAttribute('data-interaction-active'), 'false')
  assert.equal(b.element.getAttribute('data-interaction-active'), 'true')
  assert.equal(host.listeners.get('pointerenter').size, 1)
  b.update({ interaction: { mode: 'pointer' } })
  assert.equal(b.element.getAttribute('data-interaction-active'), 'false')
  host.dispatch('pointermove', { clientX: 43, clientY: 50 })
  assert.equal(b.element.getAttribute('data-interaction-active'), 'true')
  a.destroy()
  b.destroy()
  assert.equal(host.listeners.get('pointerenter').size, 0)
})

test('M7: static effects skip observer entirely and opt in on live motion changes', () => {
  const fixture = visibilityFixture()
  const still = createLightbar({ target: fixture.host, motion: 'static' })
  assert.equal(fixture.observers.length, 0)
  assert.equal(fixture.listeners.size, 0)
  still.update({ motion: 'flow' })
  assert.equal(fixture.observers.length, 1)
  fixture.observers[0].emit(fixture.host, false)
  assert.equal(still.element.getAttribute('data-paused'), 'true')
  still.update({ motion: 'static' })
  assert.equal(still.element.getAttribute('data-paused'), 'false')
  assert.equal(fixture.listeners.size, 0)
  assert.equal(fixture.disconnects, 1)
  still.update({ motion: 'wave' })
  assert.equal(fixture.observers.length, 2)
  still.destroy()
  assert.equal(fixture.disconnects, 2)
})

test('M7: static and animated siblings use only the animated observer subscription', () => {
  const fixture = visibilityFixture()
  const a = createLightbar({ target: fixture.host, motion: 'static' })
  const b = createLightbar({ target: fixture.host, motion: 'flow' })
  assert.equal(fixture.observers.length, 1)
  fixture.observers[0].emit(fixture.host, false)
  assert.equal(a.element.getAttribute('data-paused'), 'false')
  assert.equal(b.element.getAttribute('data-paused'), 'true')
  b.destroy()
  assert.equal(fixture.disconnects, 1)
  a.destroy()
})

test('M7: interpolation tests use the target document realm for both DOM and text', () => {
  const host = browserFixture()
  globalThis.CSS = { supports: () => true }
  globalThis.document.defaultView = { CSS: { supports: () => false }, getComputedStyle: globalThis.getComputedStyle }
  const line = createLightbar({ target: host, interpolation: 'oklab', autoPause: false })
  assert.doesNotMatch(line.element.children[1].children[0].style.backgroundImage, /in oklab/)
  line.destroy()
  const text = createText({ target: host, interpolation: 'oklab', autoPause: false })
  assert.doesNotMatch(host.style.getPropertyValue('background-image'), /in oklab/)
  text.destroy()
  globalThis.document.defaultView.CSS = { supports: () => true }
  const supported = createText({ target: host, interpolation: 'oklch', autoPause: false })
  assert.match(host.style.getPropertyValue('background-image'), /in oklch/)
  supported.destroy()
})

test('M7: 250 mixed effects release all DOM and original host styles without accumulated listeners', () => {
  const host = browserFixture()
  host.style.setProperty('position', 'static')
  const controllers = []
  for (let i = 0; i < 250; i++) {
    const options = { target: host, autoPause: false }
    controllers.push(i % 5 === 0 ? createGlow(options)
      : i % 5 === 1 ? createBorder({ ...options, interaction: { mode: 'pointer' } })
      : i % 5 === 2 ? createAmbient(options)
      : createLightbar({ ...options, thickness: 1 }))
  }
  assert.equal(host.children.length, 250)
  assert.equal(host.listeners.get('pointermove').size, 1)
  for (const controller of controllers.reverse()) controller.destroy()
  assert.equal(host.children.length, 0)
  assert.equal(host.listeners.get('pointermove').size, 0)
  assert.equal(host.style.getPropertyValue('isolation'), '')
  assert.equal(host.style.getPropertyValue('position'), 'static')
})

test('M7: invalid pointer updates keep the active shared subscription in place', () => {
  const host = browserFixture()
  const a = createBorder({target: host, autoPause: false, interaction: {mode: 'pointer', radius: 70}})
  const b = createBorder({target: host, autoPause: false, interaction: {mode: 'hover'}})
  for (const value of [-1, 900, Infinity, Number.NaN]) {
    assert.throws(() => a.update({interaction: {radius: value}}))
  }
  assert.equal(host.listeners.get('pointerenter').size, 1)
  assert.equal(a.element.style.getPropertyValue('--rgbkun-interaction-radius'), '70px')
  a.destroy()
  assert.equal(host.listeners.get('pointermove').size, 1)
  b.destroy()
  assert.equal(host.listeners.get('pointermove').size, 0)
})

// M8: transactional updates, borrowed inputs, and host/style ownership.
test('M8: original palette, weighted stops, and nested options are borrowed, not retained', () => {
  const host = browserFixture()
  const stops = [{color:'#ff0000',position:0},{color:'#00ff00',position:50}]
  const glow = {direction:'inside',extent:80,opacity:.25}
  const settings = {target:host,palette:stops,glow,thickness:1}
  const bar = createLightbar(settings)
  const initialGradient = bar.element.children[1].children[0].style.backgroundImage
  stops[0].color='#0000ff'
  stops[1].position=75
  glow.extent=200
  settings.thickness=30
  bar.update({duration:6000})
  assert.equal(bar.element.style.height,'1px')
  assert.equal(bar.element.children[2].style.height,'80px')
  assert.equal(bar.element.children[1].children[0].style.backgroundImage, initialGradient)
  const nextPalette = ['#112233','#445566']
  const secondGlow = {extent:90}
  bar.update({palette:nextPalette,glow:secondGlow})
  const afterUpdate = bar.element.children[1].children[0].style.backgroundImage
  nextPalette[0]='#aabbcc'
  secondGlow.extent=200
  bar.update({speed:1.2})
  assert.equal(bar.element.children[2].style.height,'90px')
  assert.equal(bar.element.children[1].children[0].style.backgroundImage,afterUpdate)
  bar.destroy()
})

test('M8: rejected complex patch has zero visible effect and controller stays usable', () => {
  const host = browserFixture()
  const bar = createBorder({target:host,thickness:1,glow:true,interaction:false})
  const root = bar.element
  const beforeColor = root.children[1].children[0].style.backgroundImage
  assert.throws(()=>bar.update({palette:['#f00','broken;'],interaction:{mode:'pointer'}}),/invalid CSS color/)
  assert.equal(root.children.length,3)
  assert.equal(root.children[1].children[0].style.backgroundImage,beforeColor)
  bar.update({thickness:3})
  assert.equal(root.style.getPropertyValue('--rgbkun-thickness'),'3px')
  bar.destroy()
})

test('M8: failed pointer installation rolls back the view and removes partial listeners', () => {
  const host = browserFixture()
  const bar = createBorder({target:host,thickness:2,autoPause:false})
  const before = bar.element.children[1].children[0].style.backgroundImage
  const originalAdd = host.addEventListener
  host.addEventListener = function(name,fn) {
    if (name === 'pointermove') throw new Error('simulated addEventListener failure')
    originalAdd.call(this,name,fn)
  }
  assert.throws(()=>bar.update({thickness:8,interaction:{mode:'pointer'}}),/simulated addEventListener/)
  assert.equal(bar.getState(),'playing')
  assert.equal(bar.element.style.getPropertyValue('--rgbkun-thickness'),'2px')
  assert.equal(bar.element.children.length,3)
  assert.equal(bar.element.children[1].children[0].style.backgroundImage,before)
  assert.equal([...host.listeners.values()].reduce((n,group)=>n+group.size,0),0)
  host.addEventListener = originalAdd
  bar.update({thickness:4,interaction:{mode:'pointer'}})
  assert.equal(bar.element.children.length,4)
  bar.destroy()
  assert.equal([...host.listeners.values()].reduce((n,group)=>n+group.size,0),0)
  assert.equal(host.style.getPropertyValue('position'),'')
})

test('M8: failed observer during initialization restores the host and all listeners', () => {
  const fixture = visibilityFixture()
  fixture.doc.defaultView.IntersectionObserver = class {
    constructor() {}
    observe() { throw new Error('simulated observer failure') }
    disconnect() {}
  }
  assert.throws(()=>createLightbar({target:fixture.host}),/simulated observer failure/)
  assert.equal(fixture.host.children.length,0)
  assert.equal(fixture.host.style.getPropertyValue('position'),'')
  assert.equal(fixture.listeners.size,0)
  fixture.doc.defaultView.IntersectionObserver = class {
    observe() {} unobserve() {} disconnect() {}
  }
  const bar = createLightbar({target:fixture.host})
  bar.destroy()
  assert.equal(fixture.listeners.size,0)
})

test('M8: failing visibility enable rolls back the previous static motion', () => {
  const fixture = visibilityFixture()
  fixture.doc.defaultView.IntersectionObserver = class {
    observe() {throw new Error('observer unavailable')}
    disconnect() {}
  }
  const bar = createLightbar({target:fixture.host,motion:'static'})
  assert.throws(()=>bar.update({motion:'flow'}),/observer unavailable/)
  assert.equal(bar.element.getAttribute('data-motion'),'static')
  assert.equal(fixture.listeners.size,0)
  bar.update({thickness:3})
  assert.equal(bar.element.style.height,'3px')
  bar.destroy()
})

test('M8: failed host acquisition during isolation setup restores temporary position', () => {
  const host = browserFixture()
  let n=0
  globalThis.getComputedStyle = () => {
    if (++n === 2) throw new Error('style lookup failed')
    return {position:'static',isolation:'auto'}
  }
  assert.throws(()=>createBackground({target:host}),/style lookup failed/)
  assert.equal(host.style.getPropertyValue('position'),'')
  assert.equal(host.children.length,0)
  globalThis.getComputedStyle = ()=>({position:'static',isolation:'auto'})
  const background=createBackground({target:host})
  background.destroy()
  assert.equal(host.style.getPropertyValue('isolation'),'')
})

test('M8: teardown respects site changes to CSS priority, even with identical values', () => {
  const host = browserFixture()
  const text = createText({target:host, motion:'static'})
  host.style.setProperty('color','transparent','important')
  text.destroy()
  assert.equal(host.style.getPropertyPriority('color'),'important')
  const lightbar = createLightbar({target:host})
  host.style.setProperty('position','relative','important')
  lightbar.destroy()
  assert.equal(host.style.getPropertyPriority('position'),'important')
})

test('M8: failed mount with invalid sync clock does not leave an attached root', () => {
  const host=browserFixture()
  host.ownerDocument.defaultView={performance:{now(){throw new Error('clock unavailable')}}}
  assert.throws(()=>createLightbar({target:host,sync:'testgroup'}),/clock unavailable/)
  assert.equal(host.children.length,0)
  assert.equal(host.style.getPropertyValue('position'),'')
  host.ownerDocument.defaultView={performance:{now(){return 42}}}
  const bar=createLightbar({target:host,sync:'testgroup'})
  bar.destroy()
})

test('M8: a renderer write failure restores the previous output without replacing its element', () => {
  const host=browserFixture()
  const bar=createLightbar({target:host,thickness:1,autoPause:false})
  const root=bar.element
  const originalSet=root.style.setProperty
  root.style.setProperty=function(name,value,priority) {
    if (name==='--rgbkun-thickness' && value==='8px') throw new Error('simulated paint failure')
    return originalSet.call(this,name,value,priority)
  }
  assert.throws(()=>bar.update({thickness:8}),/simulated paint failure/)
  assert.equal(bar.element,root)
  assert.equal(root.style.height,'1px')
  assert.equal(root.style.getPropertyValue('--rgbkun-thickness'),'1px')
  bar.update({thickness:2})
  assert.equal(root.style.height,'2px')
  bar.destroy()
})

test('M8: if a broken renderer prevents rollback, the controller fails closed and cleans up', () => {
  const host=browserFixture()
  const bar=createLightbar({target:host,autoPause:false})
  const root=bar.element
  root.style.setProperty=function(name) {
    if (name==='--rgbkun-thickness') throw new Error('persistent renderer failure')
  }
  assert.throws(()=>bar.update({thickness:4}), e => e instanceof AggregateError && /could not be rolled back/.test(e.message))
  assert.equal(bar.getState(),'destroyed')
  assert.equal(host.children.length,0)
  assert.equal(host.style.getPropertyValue('position'),'')
  assert.throws(()=>bar.update({thickness:1}),/already been destroyed/)
  bar.destroy() // Idempotent even after a failed transaction.
})

test('M8: failed visibilitychange subscription during mount releases a partial observer', () => {
  const fixture=visibilityFixture()
  fixture.doc.addEventListener=()=>{throw new Error('visibility event rejected')}
  assert.throws(()=>createLightbar({target:fixture.host}),/visibility event rejected/)
  assert.equal(fixture.host.children.length,0)
  assert.equal(fixture.host.style.getPropertyValue('position'),'')
  assert.equal(fixture.listeners.size,0)
  assert.equal(fixture.disconnects,1)
})

test('M8: repeated destruction preserves siblings and text ownership', () => {
  const host=browserFixture()
  const first=createLightbar({target:host,glow:true})
  const second=createGlow({target:host})
  assert.equal(host.children.length,2)
  assert.equal(host.style.getPropertyValue('isolation'),'isolate')
  first.destroy(); first.destroy()
  assert.equal(host.children.length,1)
  assert.equal(host.style.getPropertyValue('position'),'relative')
  second.destroy()
  assert.equal(host.style.getPropertyValue('position'),'')
  assert.equal(host.style.getPropertyValue('isolation'),'')
  const text=createText({target:host})
  assert.throws(()=>createText({target:host}),/only one text effect/)
  text.destroy()
  const another=createText({target:host})
  another.destroy()
  assert.equal(host.getAttribute('data-rgbkun-text'),null)
})

test('M8: color tokens reject URL and CSS injection fragments even without browser CSS.supports', () => {
  for (const unsafe of ['url(https://example.com/a.png)', 'red; color: blue',
    'red) /* comment */', '<svg>', 'image-set(url(x))', 'red\nbackground:blue']) {
    assert.throws(()=>resolveStops([unsafe,'#fff']),/invalid CSS color/)
  }
  assert.equal(resolveStops(['var(--accent)', 'oklch(70% 0.2 45)']).length,2)
})

test('M8: deprecated spread alias remains compatible and extent takes precedence', () => {
  const host=browserFixture()
  const bar=createLightbar({target:host,glow:{direction:'inside',spread:42}})
  const projection=bar.element.children[2]
  assert.equal(projection.style.height,'42px')
  bar.update({glow:{extent:112}})
  assert.equal(projection.style.height,'112px')
  bar.update({glow:{spread:64}})
  assert.equal(projection.style.height,'64px')
  bar.update({glow:{spread:70,extent:80}})
  assert.equal(projection.style.height,'80px')
  bar.destroy()
})
