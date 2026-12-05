import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { Layout } from '../src/pages/Layout.tsx'
import { SAMPLE_REPORT_FILE, SAMPLE_REPORT_PATH, SITE_URL } from '../src/pages/paths.ts'
import { PAID_OFFERS_VISIBLE } from '../src/app/flags.ts'
import { STATIC_PAGES } from '../src/pages/registry.tsx'
import { headTags } from '../src/pages/head.ts'
import { REPORT_FONT_FILES } from '../src/app/report.ts'

// After `vite build`: fills dist/pages.html once per static page and writes dist/<path>index.html,
// so each page has its own title and description and reads without JavaScript.
const template = readFileSync('dist/pages.html', 'utf8')

for (const p of STATIC_PAGES) {
  const body = renderToString(
    <StrictMode>
      <Layout>{p.render()}</Layout>
    </StrictMode>,
  )
  const html = template
    .replace(
      '<!-- PAGE-HEAD -->',
      headTags({ title: p.title, description: p.description, path: p.path }),
    )
    .replace('<!-- PAGE-BODY -->', body)
    .replace('data-page=""', `data-page="${p.id}"`)
  const out = `dist/${p.path}index.html`
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, html)
}
rmSync('dist/pages.html')

// SPRINT4 task 2: with paid offers on, /sample-report/ is the paid DPA review sample, plus a copy to
// download. With the flag off the free pilot sample from public/ stays as it was.
if (PAID_OFFERS_VISIBLE) {
  copyFileSync('content/sample-dpa-review/index.html', `dist/${SAMPLE_REPORT_PATH}index.html`)
  copyFileSync('content/sample-dpa-review/download.html', `dist/${SAMPLE_REPORT_FILE}`)
}

// Typography pass: the sample reports are standalone files that load the site's fonts from ../fonts/
// (same origin; the files keep CSP default-src 'none' plus font-src 'self').
mkdirSync('dist/fonts', { recursive: true })
for (const f of REPORT_FONT_FILES) copyFileSync(`src/assets/fonts/${f}`, `dist/fonts/${f}`)

// Sitemap: the landing page, every static page and the sample report.
const paths = ['', ...STATIC_PAGES.map((p) => p.path), SAMPLE_REPORT_PATH]
writeFileSync(
  'dist/sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths
    .map((p) => `  <url><loc>${SITE_URL}${p}</loc></url>`)
    .join('\n')}\n</urlset>\n`,
)
process.stdout.write(
  `prerendered ${STATIC_PAGES.length} pages for ${SITE_URL} (paid offers ${PAID_OFFERS_VISIBLE ? 'on' : 'off'})\n`,
)
