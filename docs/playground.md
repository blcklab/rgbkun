# Interactive Playground

Open `blcklab/rgbkun` in Principia and choose **Playground**. Select RGBKun for visual effects or Color & motion utilities for data-only examples.

## Explore

- **Getting started:** a gallery of all six native effects.
- **Effects:** lightbar, border, glow, background, ambient and text.
- **Advanced:** directional underglow, pointer and hover, synchronized motion, weighted palettes and controller lifecycle.
- **Utilities:** palette stops and CSS gradients, motion timing.

Change the controls, edit the HTML, CSS or JavaScript, and run the example again. The lifecycle demo also has buttons for updating, pausing, resuming, destroying and remounting the effect.

The examples use the published RGBKun 1.0.0 browser entry (`dist/index.js`). Each DOM example contains a copy of the matching RGBKun stylesheet because Principia's sandbox does not load remote stylesheets. The optional exterior border halo is ordinary CSS, not a separate RGBKun effect.

For use in your own app, import `@blcklab/rgbkun/styles.css` once. See [Getting started](getting-started.md) and the [API reference](api.md).

DOM examples use `rgbkun-` prefixed element IDs so their selectors survive the sandbox’s DOM-clobbering protection. The utilities return structured data (JSON), not a visual effect.

The existing local demo remains available with `npm run demo`.
