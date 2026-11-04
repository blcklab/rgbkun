import type { RGBKunDirection, RGBKunMotion } from '../core/types.js'

export function getMotionAxis(direction: RGBKunDirection): 'x' | 'y' {
  return direction === 'up' || direction === 'down' ? 'y' : 'x'
}

export function isReverseDirection(direction: RGBKunDirection): boolean {
  return direction === 'right' || direction === 'down'
}

export function getEffectiveDuration(duration: number, speed: number): number {
  return duration / speed
}

export type { RGBKunDirection, RGBKunMotion } from '../core/types.js'

export { getSyncDelay } from './sync.js'
