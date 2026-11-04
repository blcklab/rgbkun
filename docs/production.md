# Using RGBKun on a real website

RGBKun adds decoration; it shouldn't become a requirement for using your page. The underlying content and controls should still work without animation.

## Mount after the element exists

```js
import { createLightbar } from '@blcklab/rgbkun'
import '@blcklab/rgbkun/styles.css'

const light = createLightbar({
  target: '#content',
  placement: 'top',
  thickness: 1,
  glow: { direction: 'inside', extent: 90, falloff: 1 }
})
```

For a page whose elements are replaced dynamically, keep the returned controller and call `destroy()` before removing the host. In frameworks, do that in the normal component cleanup lifecycle; you don't need a dedicated adapter.

## Keep the lighting subtle

A narrow line often looks better than a bright border around everything. For a natural glow, start with `opacity: 0.2–0.35`, `extent: 60–120`, and a modest blur, then adjust it for your page's colors.

On a dark-to-light section transition, mount the line on the section *receiving* the glow and choose `direction: 'inside'`. Be mindful of `overflow: hidden`, isolation and stacking contexts: they determine where CSS lighting is visible. RGBKun doesn't move your elements or physically light a different surface.

## Motion and accessibility

- The stylesheet honors `prefers-reduced-motion` and leaves a static decorative treatment in place.
- Keep text contrast, focus indicators, and status information understandable without RGB effects.
- Don't use pointer-only or hover-only light as the sole indication that a control is interactive.
- Heavy blur, large ambient regions and moving text may require extra painting. Check performance on the actual devices you care about.

## Update instead of remounting

If the same section remains on screen, update its existing controller:

```js
light.update({ palette: 'ocean', speed: 0.7 })
light.pause()
light.play()

// When the section is removed:
light.destroy()
```

External changes to an original options array won't update an effect; call `update()` explicitly. Invalid options are rejected, and RGBKun attempts to retain the last valid rendering if an update fails.

## Server rendering and plain JS

You can import RGBKun on the server, but create effects only after a browser DOM exists. Its source is TypeScript/ESM and uses no framework runtime. Projects without bundlers can host the complete built `dist/` tree and load the stylesheet and modules by URL; see [Getting started](getting-started.md).

## Try a complete site

The repository includes a [full Vanilla JS example](../examples/production-site/) with a header accent, ambient hero, text lighting, interactive cards, and natural section underglow. From the repository root run `npm ci` and `npm run demo`, then open `http://localhost:8000/examples/production-site/`. This built-in Node.js demo server is for local previews, not production deployment.

For browser behavior and limitations, see [Compatibility](compatibility.md).
