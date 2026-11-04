# Compatibility

RGBKun is written in TypeScript, ships as native ES modules, and has no runtime dependencies. It works with plain HTML/JavaScript and can be used from Vue, React, Svelte, or another framework through its original DOM API.

## What the automated check covers

```bash
npm ci
npm run check
```

This runs TypeScript validation, compilation, Node unit tests, npm package auditing and an installed-package TypeScript consumer check. GitHub CI runs the same commands on Node.js 20, 22 and 24.

These are **code and packaging checks**, not automated visual tests. You don't need Python, Playwright, or browser binaries to contribute or publish a normal release.

## Browser behavior

RGBKun uses CSS transforms, masks, gradients, blur and animation. It respects `prefers-reduced-motion` and can pause animated effects when they're offscreen or in a hidden tab. SSR imports are safe, but mounting requires a browser DOM.

Earlier development experiments exercised the effects in headless Chromium, including emulated mobile widths. **Firefox, Safari/WebKit, physical Android and iOS, and low-end hardware have not been fully verified.** Don't treat passing `npm run check` as a guarantee of identical rendering or a specific frame rate in every browser.

For an important deployment, open the [live example](../examples/production-site/) on the browsers you support. In particular, look at animated borders, text clipping, directional underglow, and blur performance.
