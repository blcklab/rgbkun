import { resolveStops } from '../color/palettes.js'
import type { RGBKunOptions, RGBKunUpdate, ResolvedRGBKunOptions, RGBKunSurface, RGBKunMotion, RGBKunPlacement, RGBKunDirection, RGBKunAlign, RGBKunGlowOptions, RGBKunGlowDirection, RGBKunBlendMode, RGBKunProjectedDirection, RGBKunInterpolation, RGBKunInteractionOptions, RGBKunSyncOptions } from './types.js'

const surfaces = new Set<RGBKunSurface>(['line', 'border', 'glow', 'background', 'ambient', 'text'])
const motions = new Set<RGBKunMotion>(['flow', 'pulse', 'breathe', 'wave', 'drift', 'static'])
const placements = new Set<RGBKunPlacement>(['top', 'bottom', 'left', 'right', 'fill'])
const directions = new Set<RGBKunDirection>(['left', 'right', 'up', 'down'])
const aligns = new Set<RGBKunAlign>(['start', 'center', 'end'])
const glowDirections = new Set<RGBKunGlowDirection>(['both', 'inside', 'outside', 'up', 'down', 'left', 'right'])
const interpolations = new Set<RGBKunInterpolation>(['srgb', 'oklab', 'oklch'])
const interactionModes = new Set(['pointer', 'hover'])
const blendModes = new Set<RGBKunBlendMode>(['normal', 'screen', 'multiply', 'soft-light'])

/** Resolve semantic inside/outside relative to the selected edge, not animation motion. */
export function resolveGlowDirection(direction: RGBKunGlowDirection, placement: RGBKunPlacement): 'both' | RGBKunProjectedDirection {
  if (direction === 'both' || direction === 'up' || direction === 'down' || direction === 'left' || direction === 'right') return direction
  if (placement === 'fill') return 'both'
  const inward: Record<Exclude<RGBKunPlacement, 'fill'>, RGBKunProjectedDirection> = { top: 'down', bottom: 'up', left: 'right', right: 'left' }
  const outward: Record<RGBKunProjectedDirection, RGBKunProjectedDirection> = { down: 'up', up: 'down', right: 'left', left: 'right' }
  const side = inward[placement]
  return direction === 'inside' ? side : outward[side]
}

function numberInRange(name: string, value: number, min: number, max: number): void {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
    throw new RangeError(`RGBKun: ${name} must be a finite number between ${min} and ${max}.`)
  }
}

function isGlowOptions(value: RGBKunOptions['glow']): value is RGBKunGlowOptions {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function mergeOptions(previous: RGBKunOptions, next: RGBKunUpdate): RGBKunOptions {
  if (!next || typeof next !== 'object' || Array.isArray(next)) {
    throw new TypeError('RGBKun: update must be an options object.')
  }
  if ('target' in next || 'surface' in next) {
    throw new TypeError('RGBKun: update cannot change target or surface. Destroy and recreate the effect instead.')
  }
  const merged: RGBKunOptions = { ...previous, ...next } as RGBKunOptions
  if (previous.ambient && next.ambient) {
    merged.ambient = { ...previous.ambient, ...next.ambient }
  }
  if (previous.interaction && next.interaction && typeof next.interaction === 'object') {
    merged.interaction = { ...previous.interaction, ...next.interaction }
  }
  if (previous.sync && next.sync && typeof next.sync === 'object') {
    merged.sync = { ...(typeof previous.sync === 'string' ? { group: previous.sync } : previous.sync), ...next.sync }
  }
  if (isGlowOptions(previous.glow) && isGlowOptions(next.glow)) {
    const combined = { ...previous.glow, ...next.glow }
    // Whichever alias is explicitly updated wins, even if the old value used
    // the other name. If both are supplied in one update, extent wins.
    if (next.glow.extent !== undefined) delete combined.spread
    else if (next.glow.spread !== undefined) delete combined.extent
    merged.glow = combined
  }
  return merged
}

export function resolveOptions(options: RGBKunOptions): ResolvedRGBKunOptions {
  if (!options || typeof options !== 'object' || Array.isArray(options)) {
    throw new TypeError('RGBKun: options must be an object.')
  }
  const surface = options.surface ?? 'line'
  if (!surfaces.has(surface)) throw new TypeError(`RGBKun: invalid surface "${surface}".`)
  const placement = options.placement ?? 'top'
  if (!placements.has(placement)) throw new TypeError(`RGBKun: invalid placement "${placement}".`)
  const align = options.align ?? 'start'
  if (!aligns.has(align)) throw new TypeError(`RGBKun: invalid align "${align}".`)
  const autoPause = options.autoPause ?? true
  if (typeof autoPause !== 'boolean') throw new TypeError('RGBKun: autoPause must be a boolean.')
  const motion = options.motion ?? ((surface === 'glow' || surface === 'background') ? 'breathe' : surface === 'ambient' ? 'drift' : 'flow')
  if (!motions.has(motion)) throw new TypeError(`RGBKun: invalid motion "${motion}".`)
  const direction = options.direction ?? ((surface === 'line' && (placement === 'left' || placement === 'right')) ? 'down' : 'right')
  if (!directions.has(direction)) throw new TypeError(`RGBKun: invalid direction "${direction}".`)
  const interpolation = options.interpolation ?? 'srgb'
  if (!interpolations.has(interpolation)) throw new TypeError(`RGBKun: invalid interpolation "${interpolation}".`)
  const radius = options.radius ?? null
  if (radius !== null) numberInRange('radius', radius, 0, 1000)
  const duration = options.duration ?? (surface === 'glow' || surface === 'background' || surface === 'ambient' ? 6000 : 8000)
  const speed = options.speed ?? 1
  const thickness = options.thickness ?? 2
  const intensity = options.intensity ?? (surface === 'background' || surface === 'ambient' ? 0.35 : 1)
  const length = options.length ?? '100%'
  const zIndex = options.zIndex ?? ((surface === 'background' || surface === 'glow' || surface === 'ambient') ? -1 : 1)
  numberInRange('duration', duration, 1, 3_600_000)
  numberInRange('speed', speed, 0.01, 100)
  numberInRange('thickness', thickness, 0.5, 100)
  numberInRange('intensity', intensity, 0, 1)
  numberInRange('zIndex', zIndex, -2147483648, 2147483647)
  if (typeof length !== 'string' || !/^(?:\d+(?:\.\d+)?)(?:px|%|em|rem|vw|vh|vmin|vmax)$/.test(length)) {
    throw new TypeError('RGBKun: length must be a nonnegative CSS dimension such as "70%" or "120px".')
  }
  if (options.ambient !== undefined && (!options.ambient || typeof options.ambient !== 'object' || Array.isArray(options.ambient))) {
    throw new TypeError('RGBKun: ambient must be an object.')
  }
  const ambient = { size: options.ambient?.size ?? 45, blur: options.ambient?.blur ?? 20 }
  numberInRange('ambient.size', ambient.size, 15, 80)
  numberInRange('ambient.blur', ambient.blur, 0, 100)
  if (surface === 'text') {
    if (options.interaction) throw new TypeError('RGBKun: text does not support pointer interaction.')
    if (options.glow) throw new TypeError('RGBKun: text does not support glow; use a separate glow effect.')
  }
  let interaction: ResolvedRGBKunOptions['interaction'] = false
  if (options.interaction !== undefined && options.interaction !== false) {
    const requested = options.interaction
    if (!requested || typeof requested !== 'object' || Array.isArray(requested) || !interactionModes.has(requested.mode)) {
      throw new TypeError('RGBKun: interaction.mode must be "pointer" or "hover".')
    }
    const radius = requested.radius ?? 140
    const interactionIntensity = requested.intensity ?? 0.75
    numberInRange('interaction.radius', radius, 8, 800)
    numberInRange('interaction.intensity', interactionIntensity, 0, 1)
    interaction = { mode: requested.mode, radius, intensity: interactionIntensity }
  }
  let sync: ResolvedRGBKunOptions['sync'] = false
  if (options.sync !== undefined && options.sync !== false) {
    const requested = typeof options.sync === 'string' ? { group: options.sync } : options.sync
    if (!requested || typeof requested !== 'object' || Array.isArray(requested) ||
      typeof requested.group !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,63}$/.test(requested.group)) {
      throw new TypeError('RGBKun: sync.group must be a nonempty identifier (1–64 letters, digits, _, ., : or -).')
    }
    const offset = requested.offset ?? 0
    numberInRange('sync.offset', offset, 0, 0.999999)
    sync = { group: requested.group, offset }
  }
  const requestedGlow = options.glow ?? (surface === 'glow')
  let glow: ResolvedRGBKunOptions['glow'] = false
  if (requestedGlow === true || isGlowOptions(requestedGlow)) {
    const blur = isGlowOptions(requestedGlow) ? (requestedGlow.blur ?? 10) : (surface === 'glow' ? 20 : 10)
    const opacity = isGlowOptions(requestedGlow) ? (requestedGlow.opacity ?? 0.45) : 0.45
    const glowDirection = isGlowOptions(requestedGlow) ? (requestedGlow.direction ?? 'both') : 'both'
    // Prefer the clearer physical reach; keep legacy spread compatible.
    const extent = isGlowOptions(requestedGlow) ? (requestedGlow.extent ?? requestedGlow.spread ?? 48) : 48
    const falloff = isGlowOptions(requestedGlow) ? (requestedGlow.falloff ?? 1) : 1
    const blendMode = isGlowOptions(requestedGlow) ? (requestedGlow.blendMode ?? 'normal') : 'normal'
    numberInRange('glow.blur', blur, 0, 100)
    numberInRange('glow.opacity', opacity, 0, 1)
    if (isGlowOptions(requestedGlow) && requestedGlow.spread !== undefined) {
      numberInRange('glow.spread', requestedGlow.spread, 0, 256)
    }
    if (isGlowOptions(requestedGlow) && requestedGlow.extent !== undefined) {
      numberInRange('glow.extent', requestedGlow.extent, 0, 2048)
    }
    // When called with the legacy alias, its original validation is preserved.
    numberInRange('glow.falloff', falloff, 0.1, 1)
    if (!glowDirections.has(glowDirection)) throw new TypeError(`RGBKun: invalid glow direction "${glowDirection}".`)
    if (!blendModes.has(blendMode)) throw new TypeError(`RGBKun: invalid glow blendMode "${blendMode}".`)
    const resolvedDirection = resolveGlowDirection(glowDirection, placement)
    glow = { blur, opacity, direction: glowDirection, extent, falloff, blendMode, resolvedDirection }
  } else if (requestedGlow !== false) {
    throw new TypeError('RGBKun: glow must be a boolean or an object.')
  }
  if (surface === 'glow' && glow === false) {
    throw new TypeError('RGBKun: glow surface requires glow to be enabled.')
  }
  const stops = resolveStops(options.palette)
  if (surface === 'ambient' && stops.length > 10) throw new RangeError('RGBKun: ambient supports at most 10 color stops for paint performance.')
  return { surface, palette: stops.map(stop => stop.color), stops, ambient, interpolation, radius, motion, direction, duration, speed, thickness, intensity, placement, align, autoPause, length, glow, zIndex, interaction, sync }
}
