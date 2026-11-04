# Changelog

The project was previously developed under the working name **Kislap**. Its first public stable package name is **`@blcklab/rgbkun`**.

This changelog covers RGBKun's public lighting engine. Entries describe source versions; publishing to npm is a separate maintainer action.

## 1.0.0 — First stable release

- Add `npm run demo`: a local, zero-dependency Node.js HTTP server that builds and serves the playground and Vanilla JS website. Update public documentation to remove Python setup instructions. The server is excluded from npm publishing.
- Release under the new **`@blcklab/rgbkun`** name, with updated TypeScript type names and CSS implementation prefixes; the lighting behavior and factory methods are unchanged.
- Provide six lighting surfaces: lightbars, borders, glow, backgrounds, ambient fields, and animated text.
- Support directional underglow with a smooth, transparent far edge; customizable palettes, weighted color stops, interactions, synchronization, and lifecycle controls.
- Keep zero runtime dependencies, documented package exports, TypeScript declarations, accessible reduced-motion behavior, and a straightforward tag-based publish workflow.
- Commit to semantic versioning for the public API after 1.0. Browser-rendering differences and unverified platforms remain documented.

## 0.1.0-rc.9 — Final release candidate

- Keep the original JavaScript/TypeScript API and zero runtime dependencies.
- Improve distribution checks, Windows TypeScript consumer verification, and cross-platform developer workflows.
- Simplify normal checks to `npm ci` and `npm run check`; no mandatory Python or browser automation.
- Reorganize user documentation and local maintainer notes; keep GitHub publishing tag-based.

## 0.1.0-rc.8

- Add a complete plain JavaScript website example, an installed-package TypeScript consumer check, and a package-size audit.
- Preserve all existing effects and API options.

## 0.1.0-rc.7

- Make effect updates safer: rejected changes leave the previous configuration intact where possible.
- Improve cleanup of event listeners, visibility tracking, and host styles.
- Preserve existing effect functions and the older `glow.spread` option.

## 0.1.0-rc.6

- Share pointer listeners between interactive effects on the same element.
- Avoid unnecessary visibility observers for static lighting.
- Improve cleanup under repeated creation and destruction.

## 0.1.0-rc.5

- Add weighted color stops, ambient lighting (`createAmbient`) and gradient text (`createText`).
- Add gentle `drift` motion and headless color helpers.

## 0.1.0-rc.4

- Add `glow.extent` for projected glow reach; retain `spread` for older configurations.
- Make directional underglow fade naturally to transparency at its far edge.

## 0.1.0-rc.3

- Add optional pointer and hover illumination.
- Add synchronized animation groups and phase offsets.

## 0.1.0-rc.2

- Add directional glow, new color presets, wave motion, corner radii, and gradient interpolation options.

## 0.1.0-rc.1

- Add the interactive effects playground and npm distribution checks.

## 0.1.0-alpha.2

- Improve lightbar positioning, renderer compatibility with site CSS, and visibility handling.

## 0.1.0-alpha.1

- Initial dependency-free TypeScript engine with lightbar, border, glow, and background effects.
