# Getting started

## With npm and a bundler

```sh
npm install @blcklab/rgbkun
```

Add a divider to your page.

```html
<div id="rgb-divider" style="height: 1px"></div>
```

Once the element exists, create a lightbar. Import the stylesheet once per app.

```js
import { createLightbar } from '@blcklab/rgbkun'
import '@blcklab/rgbkun/styles.css'

const light = createLightbar({
  target: '#rgb-divider',
  placement: 'fill',
  thickness: 1
})
```

A `fill` lightbar uses the element's width and height. To draw along the edge of a section, use `placement: 'top'`, `'bottom'`, `'left'`, or `'right'`.

Use `light.update({ palette: 'neon' })` to change the colors and `light.destroy()` when you remove the element.

## With plain HTML

From the RGBKun source checkout, run `npm ci` and `npm run build` with Node.js 20 or newer. Serve the whole `dist/` directory over HTTP so the browser can load the stylesheet and all the JavaScript modules.

```html
<link rel="stylesheet" href="/dist/styles/rgbkun.css">
<div id="rgb-divider" style="height: 1px"></div>

<script type="module">
  import { createLightbar } from '/dist/index.js'

  createLightbar({ target: '#rgb-divider', placement: 'fill', thickness: 1 })
</script>
```

For more effects, try the [examples](recipes.md) or [playground](playground.md).
