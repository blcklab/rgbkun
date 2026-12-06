# API reference

Each effect takes an options object and returns a controller. Set `target` to an existing HTML element or a CSS selector, and load `@blcklab/rgbkun/styles.css` once.

## Choose an effect

| Function | Use it for |
| --- | --- |
| `createLightbar(options)` | A thin line along an edge or across its host |
| `createBorder(options)` | An animated outline |
| `createGlow(options)` | A soft halo |
| `createBackground(options)` | An animated gradient background |
| `createAmbient(options)` | Soft pools of color behind content |
| `createText(options)` | A gradient on existing text |
| `createRGB(options)` | An effect chosen through `surface` |

`createRGB()` accepts `surface: 'line'`, `'border'`, `'glow'`, `'background'`, `'ambient'`, or `'text'`. It defaults to `'line'`.

## Common options

| Option | Values | Default |
| --- | --- | --- |
| `target` | CSS selector or `HTMLElement` | Required |
| `palette` | Preset name, array of CSS colors, or array of weighted color stops | `'spectrum'` |
| `motion` | `'flow'`, `'wave'`, `'drift'`, `'pulse'`, `'breathe'`, `'static'` | `'breathe'` for glow/background, `'drift'` for ambient, `'flow'` for the rest |
| `direction` | `'left'`, `'right'`, `'up'`, `'down'` | `'down'` for a line on the left/right edge, `'right'` otherwise |
| `duration` | Cycle length in milliseconds | `6000` for glow/background/ambient, `8000` for the rest |
| `speed` | Playback multiplier. Use `2` for twice the speed. | `1` |
| `thickness` | Line or border thickness in CSS pixels, 0.5–100 | `2` |
| `length` | Lightbar length, such as `'60%'` or `'120px'` | `'100%'` |
| `placement` | Lightbar edge, `'top'`, `'bottom'`, `'left'`, `'right'`, or `'fill'` | `'top'` |
| `align` | Short lightbar alignment, `'start'`, `'center'`, or `'end'` | `'start'` |
| `radius` | Corner radius in CSS pixels | Host radius or a rounded line |
| `intensity` | Effect opacity, 0–1 | `0.35` for background/ambient, `1` for the rest |
| `interpolation` | `'srgb'`, `'oklab'`, or `'oklch'` | `'srgb'` |
| `glow` | `true`, `false`, or [glow options](#glow-and-natural-edge-lighting) | On for `createGlow()`, off for other effects |
| `ambient` | [Ambient size and blur](#ambient-gradients-and-text) | `{ size: 45, blur: 20 }` |
| `interaction` | `false` or [pointer and hover options](#hover-and-pointer-lighting) | `false` |
| `sync` | `false`, group ID, or [group options](#synchronize-effects) | `false` |
| `autoPause` | Pause when offscreen or in a hidden tab | `true` |
| `zIndex` | Effect layer stacking order | `-1` for glow/background/ambient, `1` for the rest |

Presets include `spectrum`, `neon`, `aurora`, `sunset`, `pastel`, `cyber`, `ocean`, `ember`, and `ice`.

Use `palette: ['#ff4066', '#34e6cb', '#8f63ff']` for evenly spaced colors. For custom spacing, pass stops such as `{ color: '#ff4066', position: 0 }`. Start at 0 and use increasing percentages below 100. RGBKun blends back to the first color at 100%.

## Lightbar placement and sizing

`placement` picks the edge and `direction` controls how the colors move along the bar. With `placement: 'fill'`, the lightbar takes the size of its host. See the [lightbar examples](recipes.md).

## Glow and natural edge lighting

Set `glow: true` for a halo, or pass an object to control the shape and reach. RGBKun fades directional glow to transparency at its far edge.

| Option | Values | Default |
| --- | --- | --- |
| `direction` | `'both'` for a halo, `'inside'` or `'outside'` relative to the edge, or `'up'`, `'down'`, `'left'`, `'right'` | `'both'` |
| `extent` | How far a directional glow reaches, 0–2048 CSS pixels | `48` |
| `blur` | Softness, 0–100 CSS pixels | `10`, or `20` for a glow effect with default options |
| `opacity` | Glow strength, 0–1 | `0.45` |
| `falloff` | Fraction of the reach used to fade out, 0.1–1 | `1` |
| `blendMode` | `'normal'`, `'screen'`, `'multiply'`, or `'soft-light'` | `'normal'` |

For a top lightbar, `inside` means down. For a bottom lightbar, it means up. The legacy `glow.spread` option still works. Use `extent` in new code. If both are supplied together, `extent` takes priority. See the [underglow example](recipes.md#a-soft-rgb-underglow-below-a-dark-hero).

## Ambient gradients and text

`ambient.size` sets the radius of each light pool (15–80% of the animation track). `ambient.blur` sets the softness (0–100 CSS pixels). Ambient effects accept up to 10 colors.

`createText()` colors the original text. Use one text effect per element and mount pointer lighting or glow on a separate element.

## Hover and pointer lighting

Use `interaction: { mode: 'hover' }` to light the whole surface on hover, or `mode: 'pointer'` for light that follows the pointer. Set `radius` to 8–800 CSS pixels (default 140) and `intensity` to 0–1 (default 0.75).

## Synchronize effects

Give effects the same `sync` group ID to share a clock within a document. For example, `sync: { group: 'page-lights', offset: 0.5 }` starts half a cycle ahead of `sync: 'page-lights'`. Set offsets from 0 to 0.999999. Each effect keeps its own palette, duration, direction, and play/pause state.

## Controller lifecycle

| Member | What it does |
| --- | --- |
| `element` | The mounted effect element, or the original element for text |
| `update(options)` | Changes settings in place |
| `pause()` / `play()` | Pauses or resumes animation |
| `getState()` | Returns `'playing'`, `'paused'`, or `'destroyed'` |
| `destroy()` | Removes the effect and cleans up. Safe to call again. |

You can patch individual fields of existing `glow`, `ambient`, `interaction`, and `sync` options. Invalid settings throw and leave the previous settings in place. To change `target` or `surface`, destroy the effect and create a new one.

## Public imports and TypeScript

```ts
import { createLightbar, type RGBKunController, type RGBKunOptions } from '@blcklab/rgbkun'
import { resolvePalette, resolveStops, createFlowGradient } from '@blcklab/rgbkun/color'
import { getEffectiveDuration } from '@blcklab/rgbkun/motion'
```

Public subpaths are `/core`, `/effects`, `/color`, `/motion`, and `/styles.css`. See [Using RGBKun in your app](production.md) for server rendering and cleanup.
