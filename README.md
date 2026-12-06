<p align="center">
 <img
 src="https://cdn.jsdelivr.net/gh/blcklab/rgbkun@master/docs/logo.png"
 alt="RGBKun logo"
 width="110"
/>
</p>

# RGBKun

<p align="left">
 <img src="https://img.shields.io/npm/v/@blcklab/rgbkun?style=flat-square" alt="npm version" />
 <img src="https://img.shields.io/npm/dm/@blcklab/rgbkun?style=flat-square" alt="downloads" />
 <img src="https://github.com/blcklab/rgbkun/actions/workflows/ci.yml/badge.svg?style=flat-square" alt="tests" />
 <img src="https://img.shields.io/github/license/blcklab/rgbkun?style=flat-square" alt="license" />
</p>

Add animated RGB lightbars, borders, backgrounds, glow, and text to your site. RGBKun works with plain JavaScript and TypeScript and has zero runtime dependencies.

## Quick start

```sh
npm install @blcklab/rgbkun
```

Add a divider to your page.

```html
<div id="divider" style="height: 1px"></div>
```

Import the stylesheet once in your app. Create the lightbar after the divider is on the page.

```js
import { createLightbar } from '@blcklab/rgbkun'
import '@blcklab/rgbkun/styles.css'

const light = createLightbar({
  target: '#divider',
  placement: 'fill',
  thickness: 1,
  palette: 'spectrum'
})
```

Call `light.destroy()` when you remove the divider.

## Docs

- [Getting started with npm or plain HTML](docs/getting-started.md)
- [Copyable examples](docs/recipes.md)
- [API reference](docs/api.md)
- [Interactive playground and local demos](docs/playground.md)
- [All guides](docs/README.md)
