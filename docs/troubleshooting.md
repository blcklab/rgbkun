# Troubleshooting

Here are a few things to check when an effect doesn't look right.

## The light isn't visible

Make sure the stylesheet is loaded:

```js
import '@blcklab/rgbkun/styles.css'
```

Also check that the host exists and has suitable dimensions. A standalone `placement: 'fill'` line needs a host with a nonzero height or width. A bar attached to `top` or `bottom` uses an existing section's edge.

## The glow stops abruptly or appears on the wrong side

For a divider between dark and light sections, attach the effect to the section receiving the light, set `placement: 'top'` and use `glow.direction: 'inside'`. Adjust `extent` and `falloff` until the projection fades naturally.

An ancestor's `overflow: hidden` or the page's stacking contexts can clip the glow. `direction: 'outside'` is especially sensitive to clipping.

## Animations aren't moving

Check whether you've called `pause()`, selected `motion: 'static'`, or enabled reduced motion in your system settings. Animated effects can also pause automatically when offscreen or in a hidden tab.

## The colors look different in another browser

Gradient interpolation, masking and blur rendering can vary. Try the default `interpolation: 'srgb'` and check your browser's CSS support. RGBKun falls back to sRGB interpolation when a requested newer mode isn't available.

## My browser says it cannot load an ESM import

If you're using plain HTML without a bundler, serve the whole built `dist/` directory over HTTP. Don't open pages via `file://`, and don't copy only `dist/index.js` because it imports adjacent modules. For bundled projects, import from `@blcklab/rgbkun` instead of a `dist` URL.

## `npm run check` fails on Windows

Use Node.js 20, 22 or 24, run `npm ci`, then `npm run check` from the project root. The installed-consumer test starts TypeScript through Node instead of directly spawning the Windows `tsc.cmd` wrapper, so spaces in file paths are supported. No browser testing setup is needed.

If the issue persists, the complete terminal output and the exact command are the most useful details to include in a bug report.

## The demo won't open

From the source repository, run `npm ci` and then `npm run demo`. The command builds the compiled `dist/` files before starting a local Node.js server. Visit `http://localhost:8000/demo/`; do not open `demo/index.html` using `file://`.

If port 8000 is already in use, run `npm run demo -- --port 9000` and open `http://localhost:9000/demo/`. If the browser reports a connection failure, check that the terminal is still running; stop it with `Ctrl+C` when finished. The server only binds to your own computer by default. No Python installation is required.
