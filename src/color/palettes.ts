import type { RGBKunPalette, RGBKunPaletteName, RGBKunColorStop } from '../core/types.js'

/** Presets are color sequences, not dependencies or pre-rendered assets. */
export const palettes: Readonly<Record<RGBKunPaletteName, readonly string[]>> = Object.freeze({
  spectrum: Object.freeze(['#ff365f', '#ffc247', '#8cfa66', '#25e6cb', '#429cff', '#9859ff', '#ff45c0']),
  neon: Object.freeze(['#ff39b7', '#935aff', '#16c9ff', '#3dffd2']),
  aurora: Object.freeze(['#65f4c4', '#4fa9ff', '#b57bff', '#f5a2d9']),
  sunset: Object.freeze(['#ff435f', '#ff9249', '#ffe16c', '#f969a8']),
  pastel: Object.freeze(['#ffc5da', '#cebfff', '#a8dfff', '#b5f5cb']),
  cyber: Object.freeze(['#ec27e9', '#784dff', '#00e7f0', '#08ffb8']),
  ocean: Object.freeze(['#004dbd', '#02b8ee', '#6de4ed', '#0b76ba']),
  ember: Object.freeze(['#ff3652', '#ff8740', '#ffd26a', '#ff5a45']),
  ice: Object.freeze(['#bceeff', '#75cfff', '#7eacff', '#e0e8ff'])
})

function validateColor(color: unknown): asserts color is string {
  if (typeof color !== 'string' || !color.trim() || /[;{}<>\x00-\x1f\x7f]|\/\*|\*\/|\b(?:url|image-set|expression)\s*\(|@import/i.test(color)) {
    throw new TypeError('RGBKun: invalid CSS color value in palette.')
  }
  if (typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && !CSS.supports('color', color)) {
    throw new TypeError(`RGBKun: unsupported CSS color "${color}".`)
  }
}

/** Normalize named, evenly spaced or explicitly weighted cyclic palettes. */
export function resolveStops(palette: RGBKunPalette = 'spectrum'): readonly RGBKunColorStop[] {
  let values: readonly string[] | readonly RGBKunColorStop[]
  if (typeof palette === 'string') {
    if (!Object.hasOwn(palettes, palette)) throw new TypeError(`RGBKun: unknown palette "${palette}".`)
    values = palettes[palette as RGBKunPaletteName]
  } else if (Array.isArray(palette)) {
    values = palette
  } else {
    throw new TypeError('RGBKun: palette must be a preset or an array of colors or weighted stops.')
  }
  if (values.length < 2) throw new RangeError('RGBKun: a palette needs at least two colors.')
  if (values.length > 32) throw new RangeError('RGBKun: palettes support at most 32 colors.')
  const weighted = typeof values[0] !== 'string'
  if (values.some(value => (typeof value !== 'string') !== weighted)) {
    throw new TypeError('RGBKun: do not mix color strings and weighted stops in one palette.')
  }
  if (!weighted) {
    return (values as readonly string[]).map((color, i) => {
      validateColor(color)
      return { color, position: i * 100 / values.length }
    })
  }
  let previous = -1
  return (values as readonly RGBKunColorStop[]).map((stop, i) => {
    if (!stop || typeof stop !== 'object' || Array.isArray(stop)) {
      throw new TypeError('RGBKun: each weighted stop must be an object.')
    }
    validateColor(stop.color)
    if (typeof stop.position !== 'number' || !Number.isFinite(stop.position) ||
      stop.position < 0 || stop.position >= 100 || stop.position <= previous || (i === 0 && stop.position !== 0)) {
      throw new RangeError('RGBKun: weighted positions must start at 0 and increase strictly below 100.')
    }
    previous = stop.position
    return { color: stop.color, position: stop.position }
  })
}

/** Original color-only utility stays compatible with existing consumers. */
export function resolvePalette(palette: RGBKunPalette = 'spectrum'): readonly string[] {
  return resolveStops(palette).map(stop => stop.color)
}
