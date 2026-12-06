# Examples

Import the stylesheet once and select the effect functions you want to use.

```js
import { createLightbar, createBorder, createAmbient, createText } from '@blcklab/rgbkun'
import '@blcklab/rgbkun/styles.css'
```

## A thin RGB divider

```html
<div id="divider" style="height: 1px"></div>
```

```js
createLightbar({ target: '#divider', placement: 'fill', thickness: 1 })
```

## A soft RGB underglow below a dark hero

Put the lightbar on the top edge of the light section. The glow will fade into that section.

```html
<section class="dark-hero">...</section>
<section id="light-section">...</section>
```

```js
createLightbar({
  target: '#light-section',
  placement: 'top',
  thickness: 1,
  radius: 0,
  glow: { direction: 'inside', extent: 100, blur: 14, opacity: 0.3 }
})
```

Adjust `extent` to change how far the light reaches.

## An animated card border

```js
createBorder({
  target: '#card',
  palette: 'cyber',
  thickness: 2,
  radius: 16,
  interaction: { mode: 'pointer', radius: 160 }
})
```

Use `mode: 'hover'` to light the entire border on hover.

## A short centered accent

```js
createLightbar({
  target: '#panel',
  placement: 'bottom',
  length: '60%',
  align: 'center',
  palette: 'neon'
})
```

Use `placement: 'left'` or `'right'` for a vertical accent.

## A softer hero background

```js
createAmbient({
  target: '#hero',
  palette: ['#ff4f9e', '#468bff', '#61f5c7'],
  ambient: { size: 48, blur: 24 },
  intensity: 0.3
})
```

## RGB heading text

```js
createText({ target: '#headline', palette: 'aurora', duration: 9000 })
```

## Two lightbars moving together

```js
createLightbar({ target: '#top-line', sync: 'site-lights' })
createLightbar({ target: '#bottom-line', sync: 'site-lights' })
```

Match the palette, direction, and duration if you want the lines to look the same.

## Cleanup

For effects you mount dynamically, keep the returned controllers and call `destroy()` when you remove their elements. See the [complete example site](../examples/production-site/) for several effects on one page.
