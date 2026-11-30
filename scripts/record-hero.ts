// Hero loop (owner's conversion pass): a short muted recording of the real app on the synthetic
// sample: add the sample DPA and questionnaire, open the 20 Art. 28 checks, open one to its quote.
// Usage: npm run build && npx vite preview --port 4173, then: npm run hero-video [base]
// Needs ffmpeg on PATH. Writes src/assets/hero/hero-loop.{webm,mp4} and the poster hero-poster.webp.
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium, type Locator, type Page } from '@playwright/test'

const base = process.argv[2] ?? 'http://localhost:4173/'
const out = 'src/assets/hero'
const W = 1120
const H = 900
const frames = mkdtempSync(join(tmpdir(), 'hero-'))
mkdirSync(out, { recursive: true })

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms))

// A visible pointer, drawn only in this recording (the app itself has none). CSSOM styles, so the
// page's CSP (style-src 'self') allows it.
async function addPointer(page: Page) {
  await page.evaluate(() => {
    const dot = document.createElement('div')
    dot.id = 'rec-pointer'
    Object.assign(dot.style, {
      position: 'fixed',
      left: '0px',
      top: '0px',
      width: '22px',
      height: '22px',
      marginLeft: '-11px',
      marginTop: '-11px',
      borderRadius: '50%',
      background: 'rgba(30, 58, 138, 0.35)',
      border: '2px solid rgba(30, 58, 138, 0.9)',
      zIndex: '99999',
      pointerEvents: 'none',
      transform: `translate(${window.innerWidth / 2}px, ${window.innerHeight - 120}px)`,
      transition: 'transform 450ms cubic-bezier(.2,.7,.2,1), scale 150ms ease',
    })
    document.body.append(dot)
  })
}

async function pointAt(page: Page, target: Locator) {
  const box = await target.boundingBox()
  if (!box) throw new Error('target not visible')
  const x = box.x + Math.min(box.width / 2, 80)
  const y = box.y + box.height / 2
  await page.evaluate(
    ([px, py]) => {
      const dot = document.getElementById('rec-pointer')
      if (dot) dot.style.transform = `translate(${px}px, ${py}px)`
    },
    [x, y],
  )
  await pause(500)
}

async function press(page: Page) {
  await page.evaluate(() => {
    const dot = document.getElementById('rec-pointer')
    if (!dot) return
    dot.style.scale = '0.7'
    setTimeout(() => (dot.style.scale = '1'), 150)
  })
  await pause(150)
}

const browser = await chromium.launch(
  process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
)
const page = await browser.newPage({
  viewport: { width: W, height: H },
  deviceScaleFactor: 2,
  colorScheme: 'light',
})
await page.goto(base)
await page.getByRole('button', { name: /Start: I'm answering/ }).click()
await page.locator('input[type=file]').first().waitFor({ state: 'attached' })
await addPointer(page)

const cdp = await page.context().newCDPSession(page)
const list: { file: string; t: number }[] = []
cdp.on(
  'Page.screencastFrame',
  (f: { data: string; sessionId: number; metadata: { timestamp?: number } }) => {
    const file = join(frames, `${String(list.length).padStart(5, '0')}.jpg`)
    writeFileSync(file, Buffer.from(f.data, 'base64'))
    list.push({ file, t: f.metadata.timestamp ?? Date.now() / 1000 })
    void cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId })
  },
)
await cdp.send('Page.startScreencast', {
  format: 'jpeg',
  quality: 92,
  maxWidth: W * 2,
  maxHeight: H * 2,
})
await pause(400)

const pack = 'eval/packs/pack-c'
const inputs = page.locator('input[type=file]')
const choose = page.getByRole('button', { name: /Choose file/ })
await pointAt(page, choose.first())
await press(page)
await inputs.first().setInputFiles({
  name: 'Northwind DPA (sample).md',
  mimeType: 'text/markdown',
  buffer: readFileSync(`${pack}/docs/dpa.md`),
})
await pause(450)
const qButton = choose.last()
await qButton.evaluate((el) => el.scrollIntoView({ behavior: 'smooth', block: 'center' }))
await pause(400)
await pointAt(page, qButton)
await press(page)
await inputs.last().setInputFiles({
  name: 'Customer questionnaire (sample).csv',
  mimeType: 'text/csv',
  buffer: readFileSync(`${pack}/questionnaire.csv`),
})
await pause(350)
const run = page.getByRole('button', { name: 'Check documents' })
await run.evaluate((el) => el.scrollIntoView({ behavior: 'smooth', block: 'center' }))
await pause(350)
await pointAt(page, run)
await press(page)
await run.click()
const tab = page.getByRole('tab', { name: /DPA check/ })
await tab.waitFor()
await pause(300)
await pointAt(page, tab)
await press(page)
await tab.click()
await pause(1100)
const row = page.locator('[data-item-id]').first()
await pointAt(page, row)
await press(page)
await row.click()
await pause(400)
const passage = page.locator('figure.paper').first()
await passage.evaluate((el) => el.scrollIntoView({ behavior: 'smooth', block: 'center' }))
await pause(600)
await pause(500)
await pause(1100)

// The site footer (disclaimers, links) is cropped out of the loop; the landing page shows it anyway.
const footerTop = Math.floor((await page.locator('footer').last().boundingBox())?.y ?? H)
const cropH = Math.min(H, footerTop) - (Math.min(H, footerTop) % 2)
await cdp.send('Page.stopScreencast')
await browser.close()

// Each frame lasts until the next one; the last is held briefly before the loop restarts.
const lines = list.flatMap((f, i) => {
  const next = list[i + 1]
  const d = next ? Math.max(next.t - f.t, 0.001) : 0.3
  return [`file '${f.file}'`, `duration ${d.toFixed(3)}`]
})
const last = list.at(-1)
if (last) lines.push(`file '${last.file}'`)
const concat = join(frames, 'list.txt')
writeFileSync(concat, lines.join('\n'))
const total = list.length > 1 ? (last?.t ?? 0) - (list[0]?.t ?? 0) + 0.3 : 0
process.stdout.write(`${list.length} frames, ${total.toFixed(1)} s, ${W}x${cropH}\n`)

// Played back a little faster so the loop stays within 6 to 8 seconds.
const speed = Math.max(1, total / 7.5)
const scale = `setpts=PTS/${speed.toFixed(3)},fps=24,scale=${W}:${H}:flags=lanczos,crop=${W}:${cropH}:0:0,format=yuv420p`
const ff = (args: string[]) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args])
const src = ['-f', 'concat', '-safe', '0', '-i', concat, '-vf', scale, '-an']
ff([
  ...src,
  '-c:v',
  'libvpx-vp9',
  '-b:v',
  '0',
  '-crf',
  '38',
  '-row-mt',
  '1',
  `${out}/hero-loop.webm`,
])
ff([
  ...src,
  '-c:v',
  'libx264',
  '-crf',
  '28',
  '-preset',
  'slow',
  '-movflags',
  '+faststart',
  `${out}/hero-loop.mp4`,
])
// Poster: the last frame (the opened finding with its quote).
ff([
  '-sseof',
  '-0.1',
  '-i',
  `${out}/hero-loop.mp4`,
  '-frames:v',
  '1',
  '-c:v',
  'libwebp',
  '-quality',
  '78',
  `${out}/hero-poster.webp`,
])
rmSync(frames, { recursive: true, force: true })
