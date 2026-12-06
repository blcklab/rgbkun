# Troubleshooting

| If you see this | Try this |
| --- | --- |
| The light is missing | Load `@blcklab/rgbkun/styles.css`, check that the target exists, and give a `fill` lightbar a host with a visible width and height. |
| The glow is cut off | Check the host and its ancestors for `overflow: hidden` and review their stacking order. |
| The glow goes the wrong way | Put the bar on the edge of the section receiving the glow. Use `glow.direction: 'inside'` to fade into that section. |
| The animation is still | Check for `pause()`, `motion: 'static'`, or your system's reduced-motion setting. Effects can also pause when offscreen or in a hidden tab. |
| Colors vary by browser | Try `interpolation: 'srgb'`. Masking and blur can also render differently across browsers. |
| A plain HTML import fails | Serve the full built `dist/` directory over HTTP. See [Getting started](getting-started.md#with-plain-html). |
| A local demo fails to load | Keep `npm run demo` running and open the URL it prints. See [Playground](playground.md#run-the-demos-locally) to change ports. |
