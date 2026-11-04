# API reference

RGBKun attaches decorative RGB effects to existing HTML elements. Each effect returns a controller you can update, pause, resume, or destroy. The library works in JavaScript and has TypeScript declarations built in.

```js
import { createLightbar, createBorder } from '@blcklab/rgbkun'
import '@blcklab/rgbkun/styles.css'

const line = createLightbar({ target: '#divider', thickness: 1 })
const card = createBorder({ target: '#card', palette: 'neon' })
```

## Choose an effect

| Function | Use it for |
| --- | --- |
| `createLightbar(options)` | An RGB line attached to an edge or filling its host |
| `createBorder(options)` | A moving RGB outline |
| `createGlow(options)` | Blurred RGB light |
| `createBackground(options)` | A colored background layer |
| `createAmbient(options)` | Soft, layered radial lighting |
| `createText(options)` | A gradient clipped to an existing text element |
| `createRGB(options)` | Any effect, selected with `surface` |

For `createRGB`, choose `surface: 'line' | 'border' | 'glow' | 'background' | 'ambient' | 'text'`. All other factories choose the surface for you.

## Common options

| Option | What to supply | Default |
| --- | --- | --- |
| `target` | CSS selector or `HTMLElement` | Required |
| `palette` | Preset name, color array, or weighted stops | `'spectrum'` |
| `motion` | `'flow'`, `'wave'`, `'drift'`, `'pulse'`, `'breathe'`, `'static'` | Usually `'flow'`; varies by surface |
| `direction` | `'left'`, `'right'`, `'up'`, `'down'` | Usually `'right'` |
| `duration` | Animation cycle in milliseconds | `8000` for most effects |
| `speed` | Playback multiplier, e.g. `0.5`, `1`, `2` | `1` |
| `thickness` | Line or border thickness in CSS pixels, 0.5–100 | `2` |
| `length` | CSS length such as `'60%'` or `'120px'` | `'100%'` |
| `placement` | `'top'`, `'bottom'`, `'left'`, `'right'`, `'fill'` | `'top'` |
| `align` | `'start'`, `'center'`, `'end'` | `'start'` |
| `radius` | Corner radius in CSS pixels | Host radius or pill-shaped line |
| `intensity` | Overall light opacity, 0–1 | Usually `1`; background/ambient `0.35` |
| `interpolation` | `'srgb'`, `'oklab'`, `'oklch'` | `'srgb'` |
| `glow` | `true`, `false`, or glow options | `false` on most effects |
| `ambient` | Ambient options | Default size and blur |
| `interaction` | `false`, pointer or hover options | `false` |
| `sync` | `false`, group ID, or group options | `false` |
| `autoPause` | Pause hidden or off-screen animations | `true` |
| `zIndex` | Decorative layer stacking order | Surface-dependent |

A preset can be `spectrum`, `neon`, `aurora`, `sunset`, `pastel`, `cyber`, `ocean`, `ember`, or `ice`.

For custom colors, use a simple array:

```js
palette: ['#ff4066', '#34e6cb', '#8f63ff']
```

Or choose exact positions for the colors in a repeating cycle:

```js
palette: [
  { color: '#ff4066', position: 0 },
  { color: '#34e6cb', position: 25 },
  { color: '#8f63ff', position: 75 }
]
```

Weighted positions are percentages: start with 0, increase strictly, and keep each position below 100. RGBKun blends back to the first color at the end of each cycle for a seamless repeat. `createAmbient()` accepts up to 10 palette colors to keep paint work bounded.

## Lightbar placement and sizing

```js
createLightbar({
  target: '#section',
  placement: 'bottom',
  length: '65%',
  align: 'center',
  thickness: 1,
  radius: 0
})
```

`placement` determines which side owns the line. `direction` determines where its colors travel; it does not change which side receives glow. A `fill` lightbar uses its host's existing dimensions and is useful for a standalone divider.

## Glow and natural edge lighting

Use `glow: true` for a normal halo. Pass an object for more control:

```js
createLightbar({
  target: '#light-section',
  placement: 'top',
  thickness: 1,
  glow: {
    direction: 'inside',
    extent: 100,
    blur: 16,
    opacity: 0.3,
    falloff: 1,
    blendMode: 'normal'
  }
})
```

| Glow option | Meaning |
| --- | --- |
| `direction` | `'both'` halo, `'inside'`/`'outside'` relative to edge, or physical `'up'`, `'down'`, `'left'`, `'right'` |
| `extent` | How far the projected glow reaches, 0–2048 CSS px (default 48) |
| `blur` | Softness, 0–100 CSS px (default 10) |
| `opacity` | Glow strength, 0–1 (default 0.45) |
| `falloff` | Fraction of the reach used to fade out, 0.1–1 (default 1) |
| `blendMode` | `'normal'`, `'screen'`, `'multiply'`, or `'soft-light'` |

The glow fades to transparency at its far edge. For a top lightbar, `inside` means down; for a bottom lightbar it means up. The glow is still a CSS effect on the host, not real illumination of a separate element. `glow.spread` remains a supported older alias for `extent`; use `extent` for new code. If both are supplied together, `extent` wins.

## Ambient gradients and text

```js
createAmbient({
  target: '#hero-light',
  palette: 'aurora',
  motion: 'drift',
  ambient: { size: 45, blur: 20 },
  intensity: 0.35
})

createText({
  target: '#heading',
  palette: 'neon',
  duration: 9000
})
```

`ambient.size` controls the radius of individual light pools (15–80%); `ambient.blur` controls their softness (0–100px). `createText` colors the **original text**, without inserting duplicate text nodes. One text effect can own an element at a time. Text effects do not support pointer lighting or projected glow; mount those on a separate element.

## Hover and pointer lighting

```js
const card = createBorder({
  target: '#card',
  interaction: { mode: 'pointer', radius: 150, intensity: 0.8 }
})

card.update({ interaction: { radius: 200 } })
```

Use `'hover'` to illuminate the full surface while hovered; use `'pointer'` for a small light that follows the pointer. `radius` is 8–800 CSS px and `intensity` is 0–1. These effects are decorative and should not replace keyboard focus or touch affordances.

## Synchronize effects

```js
createLightbar({ target: '#a', sync: 'page-lights' })
createLightbar({ target: '#b', sync: { group: 'page-lights', offset: 0.5 } })
```

Effects with the same group ID share animation timing within a document. `offset` is a fraction of a cycle, between 0 and less than 1. Synchronization does not automatically copy palettes, duration, direction, or play/pause commands.

## Controller lifecycle

```js
const effect = createLightbar({ target: '#line' })

effect.update({ speed: 1.5 })
effect.pause()
effect.play()
effect.getState() // 'playing', 'paused', or 'destroyed'
effect.destroy()
```

Updates are applied to the existing effect. Nested glow, ambient, interaction, and sync options can be patched without recreating it. Invalid updates leave the previous valid state intact where rollback succeeds. `target` and `surface` cannot be changed through `update()`; destroy and remount to change those.

`destroy()` is safe to call repeatedly. Other methods should not be used on a destroyed controller.

## Public imports and TypeScript

```ts
import { createLightbar, type RGBKunController, type RGBKunOptions } from '@blcklab/rgbkun'
import { resolvePalette, resolveStops, createFlowGradient } from '@blcklab/rgbkun/color'
import { getEffectiveDuration } from '@blcklab/rgbkun/motion'
```

Public subpaths are `/core`, `/effects`, `/color`, `/motion`, and `/styles.css`. You don't need an adapter or a framework dependency. Importing RGBKun in server-side JavaScript is safe, but mounting an effect requires a browser document.

The visual stylesheet respects `prefers-reduced-motion`. Effects are decorative (`aria-hidden` where applicable and no pointer capture), so keep your page's essential information readable without animation.
