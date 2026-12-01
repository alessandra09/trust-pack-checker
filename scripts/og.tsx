import { readFileSync, readdirSync } from 'node:fs'
import { chromium } from '@playwright/test'
import { renderToStaticMarkup } from 'react-dom/server'
import { OgCard } from '../src/pages/OgCard.tsx'

// npm run og: renders public/og.png (1200 x 630) from the built site's CSS and the OgCard component.
// The built files are served to the page from dist/ through request routing: fonts do not load from
// file:// URLs, and the card fell back to Times without them.
const css = readdirSync('dist/assets').find((f) => /\.css$/.test(f))
if (!css) throw new Error('Run npm run build first')
const ORIGIN = 'http://og.invalid'
const html = `<!doctype html><html lang="en" class="light"><head><meta charset="utf-8"><link rel="stylesheet" href="/assets/${css}"></head><body style="margin:0">${renderToStaticMarkup(<OgCard />)}</body></html>`
const TYPES: Record<string, string> = { css: 'text/css', woff2: 'font/woff2' }

const exec = process.env.PW_CHROMIUM_PATH
const browser = await chromium.launch(exec ? { executablePath: exec } : {})
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
await page.route(`${ORIGIN}/**`, (route) => {
  const path = new URL(route.request().url()).pathname
  if (path === '/') return route.fulfill({ body: html, contentType: 'text/html' })
  const ext = path.split('.').pop() ?? ''
  return route.fulfill({
    body: readFileSync(`dist${path}`),
    contentType: TYPES[ext] ?? 'application/octet-stream',
  })
})
await page.emulateMedia({ reducedMotion: 'reduce' })
await page.goto(`${ORIGIN}/`)
await page.evaluate(async () => {
  const faces = ["600 68px 'Source Serif 4'", "16px 'IBM Plex Mono'", '16px Inter']
  await Promise.all(faces.map((f) => document.fonts.load(f)))
  await document.fonts.ready
})
await page.screenshot({ path: 'public/og.png' })
await browser.close()
