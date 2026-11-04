> **Name change:** Earlier development archives used the working name Kislap and the proposed package name `@blcklab/kislap`. The first stable release uses `@blcklab/rgbkun`. Update imports and stylesheet paths when bringing forward an older local build.

# Upgrading RGBKun

RGBKun 1.0.0 is the first stable release. The lighting factories, configuration options, and controller methods are unchanged from the last development candidate. **Because the package has a new name, existing local integrations do need to change their import paths.** Future breaking public API changes will require a new major version.

## Updating an older local Kislap build

Replace the old proposed package import and CSS import:

```diff
-import { createLightbar } from '@blcklab/kislap'
-import '@blcklab/kislap/styles.css'
+import { createLightbar } from '@blcklab/rgbkun'
+import '@blcklab/rgbkun/styles.css'
```

The optional TypeScript type names were rebranded too. For example, `KislapOptions`, `KislapController`, and `KislapColorStop` are now `RGBKunOptions`, `RGBKunController`, and `RGBKunColorStop`. If you import the stylesheet directly from the source tree rather than using the public `styles.css` export, use `dist/styles/rgbkun.css`. Internal CSS selectors and variables have also changed from `kislap` to `rgbkun`; update any custom overrides you made against those private implementation details.

Older development archives were local release candidates, not a published compatibility promise. The root JavaScript factory names (such as `createLightbar`) remain the same.

## Existing effects

Functions such as `createLightbar()`, `createBorder()`, `createAmbient()`, `createText()`, and controller methods such as `update()` and `destroy()` still work in the latest source candidate.

Make sure you import the stylesheet once:

```js
import '@blcklab/rgbkun/styles.css'
```

## Glow reach: `spread` → `extent`

Older configurations used `glow.spread` for the reach of directional light. **`glow.extent` is now preferred** because it makes sense in every direction.

```js
// Preferred
createLightbar({
  target: '#section',
  placement: 'top',
  glow: { direction: 'inside', extent: 90, falloff: 1 }
})
```

`spread` still works. If you supply both properties in the same configuration, `extent` takes priority.

## Updating a mounted effect

Use `controller.update()` to change settings. Changing a source array or options object after mounting won't change the active instance.

A controller's `target` and `surface` cannot be changed with `update()`. Call `destroy()` and create a new instance if you need a different host or effect type.

## Framework usage

No framework adapter is required. Create the effect when its target is mounted and destroy it when the target unmounts. Future adapters, if built, will remain separate npm packages based on the core public API.
