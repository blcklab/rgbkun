import { createFlowGradient, createAmbientGradient } from '../color/gradient.js'
import { getSyncDelay } from '../motion/sync.js'
import { getMotionAxis, isReverseDirection, getEffectiveDuration } from '../motion/index.js'
import type { RGBKunProjectedDirection, ResolvedRGBKunOptions } from '../core/types.js'
import { supportedInterpolation } from './interpolation.js'

interface Track {
  element: HTMLSpanElement
  color: HTMLSpanElement
}

export interface DomView {
  readonly element: HTMLElement
  apply(options: ResolvedRGBKunOptions, paused: boolean, syncEpoch?: number): void
  setPaused(paused: boolean, syncEpoch?: number): void
  setInteractionActive(active: boolean): void
  destroy(): void
}

/** Own internal geometry inline to avoid collisions with generic site CSS such as `.card span`. */
function createLayer(doc: Document, className: string): HTMLSpanElement {
  const element = doc.createElement('span')
  element.className = className
  element.style.position = 'absolute'
  element.style.display = 'block'
  element.style.boxSizing = 'border-box'
  element.style.pointerEvents = 'none'
  element.style.inset = '0'
  return element
}

function createTrack(doc: Document, type: 'solid' | 'glow' | 'projection' | 'interaction'): Track {
  const element = createLayer(doc, `rgbkun__track rgbkun__track--${type}`)
  const color = createLayer(doc, 'rgbkun__color')
  element.appendChild(color)
  return { element, color }
}

function setGeometry(element: HTMLElement, options: ResolvedRGBKunOptions): void {
  const { surface, placement, thickness, length, align } = options
  element.style.inset = ''
  element.style.top = ''
  element.style.right = ''
  element.style.bottom = ''
  element.style.left = ''
  element.style.width = ''
  element.style.height = ''
  element.style.transform = ''
  if (surface !== 'line' || placement === 'fill') {
    element.style.inset = '0'
    return
  }
  if (placement === 'top' || placement === 'bottom') {
    element.style[placement] = '0'
    element.style.width = length
    element.style.height = `${thickness}px`
    if (align === 'start') element.style.left = '0'
    if (align === 'end') element.style.right = '0'
    if (align === 'center') {
      element.style.left = '50%'
      element.style.transform = 'translateX(-50%)'
    }
  } else {
    element.style[placement] = '0'
    element.style.height = length
    element.style.width = `${thickness}px`
    if (align === 'start') element.style.top = '0'
    if (align === 'end') element.style.bottom = '0'
    if (align === 'center') {
      element.style.top = '50%'
      element.style.transform = 'translateY(-50%)'
    }
  }
}

/** Place a gradient fading away from the emitter, physically into the chosen side. */
function setProjectionGeometry(track: HTMLElement, direction: RGBKunProjectedDirection, extent: number): void {
  track.style.inset = ''
  track.style.top = ''
  track.style.bottom = ''
  track.style.left = ''
  track.style.right = ''
  track.style.width = ''
  track.style.height = ''
  if (direction === 'up' || direction === 'down') {
    track.style.left = '0'
    track.style.width = '100%'
    track.style.height = `${extent}px`
    track.style[direction === 'down' ? 'top' : 'bottom'] = '0'
  } else {
    track.style.top = '0'
    track.style.height = '100%'
    track.style.width = `${extent}px`
    track.style[direction === 'right' ? 'left' : 'right'] = '0'
  }
}

/**
 * Build a smoothstep alpha ramp: zero slope at the bright end AND at the
 * transparent edge. Unlike the old two-stop ramp this does not expose a
 * noticeable rectangular cutoff, even on a pale receiving surface.
 * The final stop is ALWAYS 100% transparent regardless of falloff.
 */
function makeProjectionMask(direction: RGBKunProjectedDirection, falloff: number): string {
  const map = { down: 'bottom', up: 'top', left: 'left', right: 'right' } as const
  const start = 1 - falloff
  const positions = Array.from({ length: 9 }, (_, index) => {
    const t = index / 8
    const smoothstep = t * t * (3 - 2 * t)
    const opacity = Number((1 - smoothstep).toFixed(5))
    const percent = Number(((start + t * falloff) * 100).toFixed(3))
    return index === 8 ? 'transparent 100%' : `rgba(0,0,0,${opacity}) ${percent}%`
  })
  return `linear-gradient(to ${map[direction]}, #000 0%, ${positions.join(', ')})`
}

export function createDomView(host: HTMLElement): DomView {
  const doc = host.ownerDocument ?? document
  const root = createLayer(doc, 'rgbkun rgbkun--line')
  root.setAttribute('aria-hidden', 'true')
  root.setAttribute('data-interaction-active', 'false')
  root.style.userSelect = 'none'
  const glow = createTrack(doc, 'glow')
  const solid = createTrack(doc, 'solid')
  // Keep original track order intact for consumers inspecting the decorative element.
  // Projection is a separate, masked light field, not a blurred duplicate of the line.
  const projection = createTrack(doc, 'projection')
  glow.element.style.zIndex = '0'
  projection.element.style.zIndex = '1'
  solid.element.style.zIndex = '2'
  root.appendChild(glow.element)
  root.appendChild(solid.element)
  root.appendChild(projection.element)
  // Keep default lightbars lean: allocate the pointer layer only when explicitly enabled.
  let interaction: Track | null = null
  const ensureInteraction = (): Track => {
    if (interaction) return interaction
    const track = createTrack(doc, 'interaction')
    const spotMask = createLayer(doc, 'rgbkun__spot-mask')
    spotMask.appendChild(track.color)
    track.element.appendChild(spotMask)
    track.element.style.zIndex = '3'
    root.appendChild(track.element)
    interaction = track
    return track
  }
  const clearInteraction = (): void => {
    if (!interaction) return
    interaction.element.remove()
    interaction = null
  }
  host.appendChild(root)
  let previousOptions: ResolvedRGBKunOptions | null = null
  const syncTiming = (options: ResolvedRGBKunOptions, epoch?: number): void => {
    const duration = getEffectiveDuration(options.duration, options.speed)
    const delay = epoch === undefined || !options.sync ? 0 : getSyncDelay(epoch, duration, options.sync.offset, doc.defaultView?.performance?.now?.() ?? performance.now())
    const isWave = options.motion === 'wave'
    for (const track of [glow, solid, projection, ...(interaction ? [interaction] : [])]) {
      track.color.style.animationDelay = isWave ? `${delay}ms, ${delay / 2}ms` : `${delay}ms`
    }
  }


  return {
    element: root,
    apply(options, paused, syncEpoch) {
      // Precompute gradients before touching the DOM, reducing the failure
      // window for updates (including cross-document CSS.supports calls).
      const axis = getMotionAxis(options.direction)
      const gradient = options.surface === 'ambient'
        ? createAmbientGradient(options.stops, options.ambient.size)
        : createFlowGradient(options.stops, axis, supportedInterpolation(doc, options.interpolation))
      previousOptions = options
      if (options.interaction) ensureInteraction()
      else clearInteraction()
      const { surface, direction, glow: glowConfig, intensity } = options
      root.className = `rgbkun rgbkun--${surface}`
      root.setAttribute('data-motion', options.motion)
      root.setAttribute('data-axis', axis)
      root.setAttribute('data-paused', String(paused))
      root.setAttribute('data-interaction', options.interaction ? options.interaction.mode : 'none')
      root.style.zIndex = String(options.zIndex)
      root.style.borderRadius = options.radius === null ? '' : `${options.radius}px`
      root.style.setProperty('--rgbkun-thickness', `${options.thickness}px`)
      root.style.setProperty('--rgbkun-blur', `${glowConfig ? glowConfig.blur : 0}px`)
      root.style.setProperty('--rgbkun-glow-opacity', String(glowConfig ? glowConfig.opacity * intensity : 0))
      root.style.setProperty('--rgbkun-intensity', String(intensity))
      setGeometry(root, options)
      const duration = getEffectiveDuration(options.duration, options.speed)
      const isWave = options.motion === 'wave'
      for (const track of [glow, solid, projection, ...(interaction ? [interaction] : [])]) {
        // Two identical gradient cycles stay visually continuous at the -50% transform wrap.
        track.color.style.width = axis === 'x' ? '200%' : '100%'
        track.color.style.height = axis === 'y' ? '200%' : '100%'
        track.color.style.backgroundImage = gradient
        track.color.style.filter = surface === 'ambient' ? `blur(${options.ambient.blur}px)` : ''
        track.color.style.animationDuration = isWave ? `${duration}ms, ${duration * .5}ms` : `${duration}ms`
        track.color.style.animationDirection = isWave
          ? `${isReverseDirection(direction) ? 'reverse' : 'normal'}, normal`
          : isReverseDirection(direction) ? 'reverse' : 'normal'
      }
      syncTiming(options, syncEpoch)
      root.style.setProperty('--rgbkun-interaction-radius', `${options.interaction ? options.interaction.radius : 140}px`)
      root.style.setProperty('--rgbkun-interaction-opacity', String(options.interaction ? options.interaction.intensity * intensity : 0))
      const projected = glowConfig !== false && glowConfig.resolvedDirection !== 'both' && glowConfig.extent > 0
      glow.element.style.display = glowConfig && !projected ? 'block' : 'none'
      solid.element.style.display = surface === 'glow' ? 'none' : 'block'
      projection.element.style.display = projected ? 'block' : 'none'
      if (glowConfig) {
        glow.element.style.mixBlendMode = glowConfig.blendMode
        projection.element.style.mixBlendMode = glowConfig.blendMode
      }
      if (glowConfig && projected) {
        const physical = glowConfig.resolvedDirection as RGBKunProjectedDirection
        setProjectionGeometry(projection.element, physical, glowConfig.extent)
        projection.element.style.opacity = String(glowConfig.opacity * intensity)
        projection.element.style.setProperty('--rgbkun-projection-mask', makeProjectionMask(physical, glowConfig.falloff))
        // Blur within the projected field, whose mask prevents illumination on the other side.
        projection.color.style.filter = `blur(${Math.min(glowConfig.blur, glowConfig.extent / 2)}px)`
      }
    },
    setPaused(paused, syncEpoch) {
      const wasPaused = root.getAttribute('data-paused') === 'true'
      root.setAttribute('data-paused', String(paused))
      // Rejoin the current group phase after a manual or visibility pause.
      if (!paused && wasPaused && previousOptions?.sync) syncTiming(previousOptions, syncEpoch)
    },
    setInteractionActive(active) {
      root.setAttribute('data-interaction-active', String(active))
    },
    destroy() {
      root.remove()
    }
  }
}
