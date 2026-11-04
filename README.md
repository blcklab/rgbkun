# RGBKun

**Beautiful RGB lighting for the web, without the extra weight.**

RGBKun adds flowing lightbars, animated borders, soft glow, ambient gradients, and colorful text to ordinary HTML elements. It is written in TypeScript, works in plain JavaScript, and has **zero runtime dependencies**. No framework is required.

> **Version 1.0.0** — the first stable RGBKun API. Publishing is a separate step; source files alone don't confirm npm registry availability.

## Quick start

```bash
npm install @blcklab/rgbkun
```

Add an element to your page:

```html
<div id="light" style="height: 1px; width: 100%"></div>
```

Then create a lightbar:

```js
import { createLightbar } from '@blcklab/rgbkun'
import '@blcklab/rgbkun/styles.css'

const light = createLightbar({
  target: '#light',
  placement: 'fill',
  thickness: 1,
  palette: 'spectrum',
  motion: 'flow',
  glow: { blur: 10, opacity: 0.3 }
})

// Change it anytime.
light.update({ palette: 'neon', speed: 1.5 })

// Release the effect when you no longer need it.
light.destroy()
```

The stylesheet is required for visual effects. Import it **once** in your app.

## A lightbar with natural underglow

Want a fine RGB line between a dark hero and a light section, with color fading *into the light section*? Attach it to the receiving section:

```html
<section class="hero">...</section>
<section id="content">...</section>
```

```js
createLightbar({
  target: '#content',
  placement: 'top',
  thickness: 1,
  palette: 'spectrum',
  glow: {
    direction: 'inside',
    extent: 100,
    blur: 16,
    opacity: 0.28,
    falloff: 1
  }
})
```

`extent` is how far the color reaches in CSS pixels. `falloff` makes the glow fade away smoothly, without a visible far edge. Some layouts clip effects with `overflow: hidden`; check the receiving section's layout if you cannot see the glow.

## Effects

| Function | What it does |
| --- | --- |
| `createLightbar()` | Very thin horizontal or vertical RGB lines |
| `createBorder()` | Animated borders for cards, panels, and buttons |
| `createGlow()` | Soft light around or behind an element |
| `createBackground()` | Animated gradient backgrounds |
| `createAmbient()` | Diffused light pools for large sections |
| `createText()` | Moving RGB colors inside the original text |
| `createRGB()` | Pick any of the above using a `surface` option |

Try presets such as `spectrum`, `neon`, `aurora`, `sunset`, `pastel`, `cyber`, `ocean`, `ember`, and `ice`, or use your own colors. RGBKun also supports precise color stops, pointer and hover lighting, synchronized effects, and reduced-motion preferences.

## JavaScript first, framework-friendly

RGBKun runs directly in a browser and does not depend on Vue, React, Svelte, or another UI framework. You can use its original DOM API inside any framework's mount/unmount lifecycle. Dedicated framework adapters can come later; they are not required.

For a site without a bundler, build and host the **complete** `dist/` directory, link `dist/styles/rgbkun.css`, and import `dist/index.js` in a `<script type="module">`. The JS modules use relative imports, so copying only `index.js` is not enough. See [Getting started](docs/getting-started.md).

## Examples and docs

- [Getting started](docs/getting-started.md) — install, first effect, and plain HTML
- [Examples](docs/recipes.md) — thin lines, underglow, borders, text, ambient light
- [API reference](docs/api.md) — all options, presets, controller methods, and TypeScript types
- [Production tips](docs/production.md) — cleanup, performance, and integrating with your site
- [Troubleshooting](docs/troubleshooting.md) — common layout and build issues
- [Compatibility](docs/compatibility.md) — what is tested and what isn't
- [Upgrading](docs/migration.md) — moving from the release candidates to 1.0
- [Changelog](CHANGELOG.md)

## Run the examples locally

```bash
npm ci
npm run check
python -m http.server 8000
```

In Windows PowerShell, you can use `py -m http.server 8000`. Open [the playground](http://localhost:8000/demo/) or [the complete example site](http://localhost:8000/examples/production-site/).

`npm run check` typechecks, builds, runs unit tests, verifies the npm package, and tests its exported TypeScript types. No Python Playwright or browser automation is needed for that check.

RGBKun uses browser CSS and is designed for modern web projects. Browser rendering, particularly masks and large blurred areas, may differ by platform; Firefox, Safari and physical-device coverage have not been fully certified.

MIT licensed.
