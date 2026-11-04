import { createRGB } from '../core/controller.js'
import type { RGBKunController, RGBKunOptions } from '../core/types.js'

export type RGBKunEffectOptions = Omit<RGBKunOptions, 'surface'>

export function createLightbar(options: RGBKunEffectOptions): RGBKunController {
  return createRGB({ ...options, surface: 'line' })
}

export function createBorder(options: RGBKunEffectOptions): RGBKunController {
  return createRGB({ ...options, surface: 'border' })
}

export function createGlow(options: RGBKunEffectOptions): RGBKunController {
  return createRGB({ ...options, surface: 'glow' })
}

export function createBackground(options: RGBKunEffectOptions): RGBKunController {
  return createRGB({ ...options, surface: 'background' })
}

/** Native gradient-clipped text; preserves the original text nodes. */
export function createText(options: RGBKunEffectOptions): RGBKunController {
  return createRGB({ ...options, surface: 'text' })
}

/** Multiple slow, softly blended radial RGB light pools. */
export function createAmbient(options: RGBKunEffectOptions): RGBKunController {
  return createRGB({ ...options, surface: 'ambient' })
}
