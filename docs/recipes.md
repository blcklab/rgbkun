# Examples

These are small patterns you can copy into your own site. Add the stylesheet once, then create the effect you need:

```js
import {
  createLightbar,
  createBorder,
  createAmbient,
  createText
} from '@blcklab/rgbkun'
import '@blcklab/rgbkun/styles.css'
```

## A thin RGB divider

```html
<div id="divider" style="width:100%;height:1px"></div>
```

```js
const divider = createLightbar({
  target: '#divider',
  placement: 'fill',
  thickness: 1,
  palette: 'spectrum',
  duration: 8000
})
```

A standalone line can be as thin as `0.5` CSS pixels. Its perceived size will depend on your display's pixel density.

## A soft RGB underglow below a dark hero

Put the line on the **top edge of the light section**, not the bottom of the dark hero. That gives the light a surface to fade into.

```html
<section class="dark-hero">...</section>
<section id="white-section">...</section>
```

```js
const edge = createLightbar({
  target: '#white-section',
  placement: 'top',
  thickness: 1,
  radius: 0,
  palette: 'spectrum',
  motion: 'flow',
  glow: {
    direction: 'inside',
    extent: 100,
    blur: 14,
    opacity: 0.3,
    falloff: 1
  }
})
```

The line stays crisp while the color gently fades away. Use a smaller `extent` for a tighter light and a larger one for a deeper projection. Layout clipping and stacking order can affect how the glow appears.

## An animated card border

```js
const card = createBorder({
  target: '#card',
  palette: 'cyber',
  thickness: 2,
  radius: 16,
  interaction: { mode: 'pointer', radius: 160, intensity: 0.8 }
})
```

Switch `mode: 'pointer'` to `mode: 'hover'` for a simpler effect. Keep the card's normal focus styles so keyboard users can navigate without depending on lighting.

## A short centered accent

```js
createLightbar({
  target: '#panel',
  placement: 'bottom',
  length: '60%',
  align: 'center',
  thickness: 2,
  palette: 'neon'
})
```

For a vertical accent, use `placement: 'left'` or `'right'` and a `length` such as `'80%'`.

## A softer hero background

```js
const background = createAmbient({
  target: '#hero-lighting',
  palette: ['#ff4f9e', '#468bff', '#61f5c7'],
  motion: 'drift',
  ambient: { size: 48, blur: 24 },
  intensity: 0.3
})
```

Give the ambient layer space to render and keep it behind readable content. Large blur areas can be expensive on some devices.

## RGB heading text

```js
const heading = createText({
  target: '#headline',
  palette: 'aurora',
  motion: 'flow',
  duration: 9000
})
```

The original text stays in the document and accessibility tree. Avoid another animation manipulating the heading's background while RGBKun owns it.

## Two lightbars moving together

```js
const top = createLightbar({ target: '#top-line', sync: 'site-lights' })
const bottom = createLightbar({ target: '#bottom-line', sync: 'site-lights' })
```

For the closest visual match, use the same palette, direction, and timing on both elements. `sync` shares a clock, not their configuration.

## Cleanup

Keep references to effects when a page or component may be removed:

```js
for (const effect of [divider, edge, card, background, heading]) {
  effect.destroy()
}
```

If an example doesn't apply to your page, you don't need that effect. See the [API reference](api.md) for every option or explore the [full Vanilla JS site](../examples/production-site/).
