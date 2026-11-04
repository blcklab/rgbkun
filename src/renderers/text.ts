import { supportedInterpolation } from './interpolation.js'
import { createFlowGradient } from '../color/gradient.js'
import { getMotionAxis, isReverseDirection, getEffectiveDuration } from '../motion/index.js'
import { getSyncDelay } from '../motion/sync.js'
import type { ResolvedRGBKunOptions } from '../core/types.js'
import type { DomView } from './dom.js'

interface OwnedStyle { original: string; priority: string; applied: string }
const owners = new WeakSet<HTMLElement>()

/** Text lighting modifies only this element's own paint, never copies or wraps its text nodes. */
export function createTextView(host: HTMLElement): DomView {
  if (owners.has(host)) throw new Error('RGBKun: only one text effect can own an element at a time.')
  owners.add(host)
  const originalAttribute = host.getAttribute('data-rgbkun-text')
  const styles = new Map<string, OwnedStyle>()
  let previous: ResolvedRGBKunOptions | null = null
  const set = (name: string, value: string): void => {
    let owned = styles.get(name)
    if (!owned) {
      owned = { original: host.style.getPropertyValue(name), priority: host.style.getPropertyPriority(name), applied: '' }
      styles.set(name, owned)
    }
    host.style.setProperty(name, value, owned.priority)
    owned.applied = host.style.getPropertyValue(name)
  }
  const timing = (options: ResolvedRGBKunOptions, epoch?: number): void => {
    const duration = getEffectiveDuration(options.duration, options.speed)
    const delay = epoch === undefined || !options.sync ? 0
      : getSyncDelay(epoch, duration, options.sync.offset, host.ownerDocument.defaultView?.performance?.now?.() ?? performance.now())
    set('animation-delay', `${delay}ms`)
  }
  const motionName = (options: ResolvedRGBKunOptions): string => {
    const axis = getMotionAxis(options.direction)
    if (options.motion === 'static') return 'none'
    if (options.motion === 'pulse' || options.motion === 'breathe') return `rgbkun-text-${options.motion}`
    if (options.motion === 'drift') return `rgbkun-text-drift-${axis}`
    // Wave uses a stable moving gradient on text; no opacity affecting its children.
    return `rgbkun-text-flow-${axis}`
  }
  return {
    element: host,
    apply(options, paused, epoch) {
      previous = options
      host.setAttribute('data-rgbkun-text', 'true')
      const axis = getMotionAxis(options.direction)
      // Clip the gradient to glyphs, but preserve original text nodes, formatting, and accessibility.
      const interpolation = supportedInterpolation(host.ownerDocument ?? document, options.interpolation)
      const gradient = createFlowGradient(options.stops, axis, interpolation)
      set('background-image', gradient)
      set('background-size', axis === 'x' ? '200% 100%' : '100% 200%')
      set('background-repeat', 'no-repeat')
      set('background-position', '0% 0%')
      set('background-clip', 'text')
      set('-webkit-background-clip', 'text')
      set('color', 'transparent')
      set('-webkit-text-fill-color', 'transparent')
      set('opacity', String(options.intensity))
      set('animation-name', motionName(options))
      set('animation-duration', `${getEffectiveDuration(options.duration, options.speed)}ms`)
      set('animation-timing-function', options.motion === 'drift' || options.motion === 'pulse' || options.motion === 'breathe' ? 'ease-in-out' : 'linear')
      set('animation-iteration-count', 'infinite')
      set('animation-direction', isReverseDirection(options.direction) ? 'reverse' : 'normal')
      set('animation-fill-mode', 'both')
      set('animation-play-state', paused ? 'paused' : 'running')
      timing(options, epoch)
    },
    setPaused(paused, epoch) {
      if (!paused && previous?.sync) timing(previous, epoch)
      set('animation-play-state', paused ? 'paused' : 'running')
    },
    setInteractionActive() { /* Text deliberately has no pointer overlay. */ },
    destroy() {
      if (host.getAttribute('data-rgbkun-text') === 'true') {
        if (originalAttribute === null) host.removeAttribute('data-rgbkun-text')
        else host.setAttribute('data-rgbkun-text', originalAttribute)
      }
      for (const [name, { original, priority, applied }] of styles) {
        // Preserve site changes performed after RGBKun last touched a property.
        if ((host.style.getPropertyValue(name) !== applied || host.style.getPropertyPriority(name) !== priority)) continue
        if (original) host.style.setProperty(name, original, priority)
        else host.style.removeProperty(name)
      }
      styles.clear()
      owners.delete(host)
    }
  }
}
