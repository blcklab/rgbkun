import { mkdir, copyFile } from 'node:fs/promises'
const dst = new URL('../dist/styles/', import.meta.url)
await mkdir(dst, { recursive: true })
await copyFile(new URL('../src/styles/rgbkun.css', import.meta.url), new URL('rgbkun.css', dst))
