import type { RGBKunInterpolation } from '../core/types.js'

/** Query the target document's CSS implementation (important for iframes and
 * cross-document mounts), not the module's global window. */
export function supportedInterpolation(doc: Document, choice: RGBKunInterpolation): RGBKunInterpolation {
  if (choice === 'srgb') return 'srgb'
  const css = doc.defaultView ? doc.defaultView.CSS : (typeof CSS === 'undefined' ? undefined : CSS)
  if (css?.supports?.('background-image', `linear-gradient(to right in ${choice}, red, blue)`)) return choice
  return 'srgb'
}
