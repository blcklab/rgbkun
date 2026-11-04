import type { RGBKunOptions } from './types.js'

/**
 * Options are borrowed at the API boundary, never retained by reference.
 * Copy only the known mutable configuration shapes; DOM targets remain identical.
 * Invalid inputs still flow to resolveOptions for descriptive validation errors.
 */
export function snapshotOptions(options: RGBKunOptions): RGBKunOptions {
  if (!options || typeof options !== 'object' || Array.isArray(options)) return options
  const copy: RGBKunOptions = { ...options }
  if (Array.isArray(options.palette)) {
    copy.palette = options.palette.map(stop =>
      stop && typeof stop === 'object' ? { ...stop } : stop
    ) as Exclude<RGBKunOptions['palette'], undefined>
  }
  if (options.glow && typeof options.glow === 'object' && !Array.isArray(options.glow)) copy.glow = { ...options.glow }
  if (options.ambient && typeof options.ambient === 'object' && !Array.isArray(options.ambient)) copy.ambient = { ...options.ambient }
  if (options.interaction && typeof options.interaction === 'object' && !Array.isArray(options.interaction)) copy.interaction = { ...options.interaction }
  if (options.sync && typeof options.sync === 'object' && !Array.isArray(options.sync)) copy.sync = { ...options.sync }
  return copy
}
