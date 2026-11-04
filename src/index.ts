export { createRGB } from './core/controller.js'
export { createLightbar, createBorder, createGlow, createBackground, createAmbient, createText } from './effects/index.js'
export { palettes, resolvePalette, resolveStops, createFlowGradient, createAmbientGradient } from './color/index.js'
export { getMotionAxis, isReverseDirection, getEffectiveDuration, getSyncDelay } from './motion/index.js'
export type { RGBKunEffectOptions } from './effects/index.js'
export type {
  RGBKunAmbientOptions, RGBKunColorStop, RGBKunAlign, RGBKunBlendMode, RGBKunController, RGBKunDirection, RGBKunGlowDirection, RGBKunProjectedDirection, RGBKunGlowOptions, RGBKunMotion,
  RGBKunInteractionMode, RGBKunInteractionOptions, RGBKunSyncOptions, RGBKunOptions, RGBKunPalette, RGBKunPaletteName, RGBKunInterpolation, RGBKunPlacement,
  RGBKunState, RGBKunSurface, RGBKunTarget, RGBKunUpdate
} from './core/types.js'
