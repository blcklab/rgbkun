/** CSS gradients designed to repeat exactly at the half-track transform boundary. */
import type { RGBKunColorStop, RGBKunInterpolation } from '../core/types.js'
import { resolveStops } from './palettes.js'

function validatedSpace(interpolation: RGBKunInterpolation): string {
  if (!(['srgb', 'oklab', 'oklch'] as readonly string[]).includes(interpolation)) {
    throw new TypeError('RGBKun: unsupported gradient interpolation.')
  }
  return interpolation === 'srgb' ? '' : ` in ${interpolation}`
}

/** Positions describe a single 0–100% cycle; duplicated into a seamless 200% track. */
export function createFlowGradient(
  colors: readonly string[] | readonly RGBKunColorStop[],
  axis: 'x' | 'y' = 'x',
  interpolation: RGBKunInterpolation = 'srgb'
): string {
  const space = validatedSpace(interpolation)
  const stops = resolveStops(colors)
  const parts: string[] = []
  for (const cycle of [0, 1]) {
    for (const stop of stops) {
      parts.push(`${stop.color} ${Number(((cycle * 100 + stop.position) / 2).toFixed(5))}%`)
    }
  }
  parts.push(`${stops[0]!.color} 100%`)
  return `linear-gradient(to ${axis === 'x' ? 'right' : 'bottom'}${space}, ${parts.join(', ')})`
}

/** Two identical banks of soft radial light sources, moving on the same cyclic track. */
export function createAmbientGradient(stopsInput: readonly string[] | readonly RGBKunColorStop[], size = 45): string {
  if (!Number.isFinite(size) || size < 15 || size > 80) throw new RangeError('RGBKun: ambient.size must be 15–80.')
  const stops = resolveStops(stopsInput)
  if (stops.length > 10) throw new RangeError('RGBKun: ambient supports at most 10 color stops for paint performance.')
  const layers: string[] = []
  for (const cycle of [0, 1]) {
    stops.forEach((stop, i) => {
      const x = Number(((cycle * 100 + stop.position) / 2).toFixed(3))
      const y = [30, 68, 45, 75, 25][i % 5]
      layers.push(`radial-gradient(ellipse ${size / 2}% ${size}% at ${x}% ${y}%, ${stop.color} 0%, transparent 100%)`)
    })
  }
  // Add the first orb at the far edge so the right-hand half is identical
  // to the left-hand half at the instant the flow animation wraps.
  const first = stops[0]!
  layers.push(`radial-gradient(ellipse ${size / 2}% ${size}% at 100% 30%, ${first.color} 0%, transparent 100%)`)
  return layers.join(', ')
}
