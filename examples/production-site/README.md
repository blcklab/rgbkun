# RGBKun example website

A small, complete website built with plain HTML, CSS, JavaScript and RGBKun. It shows a thin header accent, ambient hero lighting, RGB text, animated cards and a natural underglow on a light section.

From the repository root:

```bash
npm ci
npm run build
python -m http.server 8000
```

On Windows you can use `py -m http.server 8000` for the final command. Open `http://localhost:8000/examples/production-site/`.

The example imports the built RGBKun files from `dist/` so you can run it without a bundler. Keep the whole `dist/` tree available and serve it over HTTP rather than opening `index.html` using `file://`.

In a project using an npm-compatible bundler, replace the local imports with:

```js
import { createLightbar, createAmbient, createText, createBorder } from '@blcklab/rgbkun'
import '@blcklab/rgbkun/styles.css'
```

The page updates its active effects when colors change and releases them during page teardown. The RGB layers are decorative, and reduced-motion preferences are respected.
