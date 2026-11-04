# Getting started

RGBKun adds animated RGB lighting to an element that's already on your page. It does not replace the element or require a component framework.

## Install

```bash
npm install @blcklab/rgbkun
```

If you're using a bundler such as Vite, import the library and stylesheet:

```js
import { createLightbar } from '@blcklab/rgbkun'
import '@blcklab/rgbkun/styles.css'
```

The stylesheet is needed for the color animations and glow. Import it once for your whole application.

## Make a 1px RGB line

```html
<div id="rgb-divider" style="width: 100%; height: 1px"></div>
```

```js
const light = createLightbar({
  target: '#rgb-divider',
  placement: 'fill',
  thickness: 1,
  palette: 'spectrum'
})
```

You can also put a line on an edge of an existing element:

```js
createLightbar({
  target: '#header',
  placement: 'bottom',
  thickness: 2,
  palette: 'ocean'
})
```

The host keeps its own dimensions. For a standalone `fill` lightbar, give the HTML element the height or width you want.

## Change or remove an effect

All effect functions return a controller:

```js
light.update({ speed: 0.6, palette: 'neon' })
light.pause()
light.play()
light.destroy()
```

Call `destroy()` when the host leaves the page, especially if your app changes routes or removes elements dynamically.

## Use it in plain HTML without a bundler

Build RGBKun from its source, then serve the entire `dist/` directory:

```html
<link rel="stylesheet" href="/dist/styles/rgbkun.css">
<div id="rgb-divider" style="height: 1px"></div>
<script type="module">
  import { createLightbar } from '/dist/index.js'
  createLightbar({ target: '#rgb-divider', placement: 'fill', thickness: 1 })
</script>
```

Don't copy only `dist/index.js`; its other JavaScript modules live in adjacent directories. Use an HTTP server rather than opening an HTML file directly with `file://`.

## Try the included demos

From the RGBKun **source repository** (not from a consuming project's `node_modules` folder):

```bash
npm ci
npm run demo
```

The command builds RGBKun and starts a local server using Node.js alone. Open `http://localhost:8000/demo/` for the playground or `http://localhost:8000/examples/production-site/` for the complete website. Press `Ctrl+C` to stop it. To use a different port, run `npm run demo -- --port 9000`.

You don't need Python, browser automation or a framework. The development server is not shipped in the npm distribution.

## Next steps

See [Examples](recipes.md) for natural underglow, glowing cards, ambient backgrounds, and RGB text. The [API reference](api.md) describes every option, including `glow.extent`, motion, and color palettes.
