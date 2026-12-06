# Using RGBKun in your app

## Mount and clean up effects

Create the effect after its target exists in the browser. In a framework, use the component's mount and cleanup hooks. Call `destroy()` when the component unmounts.

```js
import { createLightbar } from '@blcklab/rgbkun'

const light = createLightbar({ target: '#header', placement: 'bottom' })

// When your app changes theme:
light.update({ palette: 'ocean', speed: 0.7 })

// When the header unmounts:
light.destroy()
```

You can import RGBKun during server rendering. Create effects after the browser has mounted the page.

## Keep content readable

- RGBKun honors `prefers-reduced-motion` and keeps the effect static when reduced motion is enabled.
- Keep text contrast and keyboard focus visible with any palette. Use hover and pointer lighting as decoration.

## Check blur and clipping

Large blurred regions and animated text can be expensive to paint. Check the effect on the devices you support. If a glow is cut off, check its host and ancestors for `overflow: hidden`.

See the [complete example site](../examples/production-site/) for a page with ambient light, RGB text, interactive cards, and underglow.
