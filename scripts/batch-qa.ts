// Batch QA (SPRINT3 task 2): runs eval/fixtures/batch35 (35 files) and a 50-file stress case through the
// real UI, compares with key.json and writes docs/BATCH_QA.md.
// Usage: npm run build && npx vite preview --port 4173, then: tsx scripts/batch-qa.ts [base]
// and npx prettier --write docs/BATCH_QA.md
import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium, type Page } from '@playwright/test'

const base = process.argv[2] ?? 'http://localhost:4173/trust-pack-checker/'
const DIR = 'eval/fixtures/batch35'
type KeyDoc = { missing?: string[]; present?: string[]; unreadable?: string }
const key = JSON.parse(readFileSync(`${DIR}/key.json`, 'utf8')) as {
  documents: Record<string, KeyDoc>
}
const files = readdirSync(DIR)
  .filter((f) => /^dpa-/.test(f))
  .sort()

type Run = {
  files: number
  rows: number
  errors: string[]
  seconds: number
  measured: string
  heapMb: number | null
  external: string[]
  statuses: Record<string, Record<string, string>>
}

async function run(page: Page, paths: string[]): Promise<Run> {
  const external: string[] = []
  page.on('request', (r) => {
    if (!r.url().startsWith(new URL(base).origin)) external.push(r.url())
  })
  await page.goto(base)
  await page.getByRole('button', { name: /Start: I'm reviewing several DPAs/ }).click()
  await page.locator('input[type="file"][multiple]').setInputFiles(paths)
  const t0 = Date.now()
  await page.getByRole('button', { name: /^Check \d+ documents$/ }).click()
  await page.getByText(/^Analysed \d+ documents in/).waitFor({ timeout: 300_000 })
  const seconds = (Date.now() - t0) / 1000
  const measured = (await page.getByText(/^Analysed \d+ documents in/).textContent()) ?? ''
  const heapMb = await page.evaluate(() => {
    const m = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory
    return m ? Math.round(m.usedJSHeapSize / 1e6) : null
  })
  const errors = await page.locator('[role="alert"] li').allTextContents()
  const statuses = await page.evaluate(() => {
    const out: Record<string, Record<string, string>> = {}
    const heads = [...document.querySelectorAll('.batch-table thead th')].map(
      (th) => th.getAttribute('title') ?? '',
    )
    for (const tr of document.querySelectorAll('.batch-table tbody tr')) {
      const name = tr.querySelector('th')?.textContent ?? ''
      const row: Record<string, string> = {}
      out[name] = row
      tr.querySelectorAll('td').forEach((td, i) => {
        row[heads[i + 1] ?? String(i)] = (td.textContent ?? '').replace(/^[^A-Za-z]+/, '').trim()
      })
    }
    return out
  })
  return {
    files: paths.length,
    rows: Object.keys(statuses).length,
    errors,
    seconds,
    measured,
    heapMb,
    external,
    statuses,
  }
}

const rules = JSON.parse(readFileSync('src/data/art28.rules.json', 'utf8')) as {
  rules: { id: string; title: string }[]
}
const title = (id: string) => rules.rules.find((r) => r.id === id)?.title ?? id

const browser = await chromium.launch(
  process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
)
const page35 = await browser.newPage()
const r35 = await run(
  page35,
  files.map((f) => join(DIR, f)),
)
let detected = 0
let missingTotal = 0
let falseAlarms = 0
let presentTotal = 0
const misses: string[] = []
const alarms: string[] = []
for (const [name, k] of Object.entries(key.documents)) {
  if (k.unreadable) continue
  const row = r35.statuses[name] ?? {}
  for (const id of k.missing ?? []) {
    missingTotal++
    if (row[title(id)] === 'Not found in text') detected++
    else misses.push(`${name}: ${id} (${row[title(id)] ?? 'no row'})`)
  }
  for (const id of k.present ?? []) {
    presentTotal++
    if (row[title(id)] === 'Not found in text') {
      falseAlarms++
      alarms.push(`${name}: ${id}`)
    }
  }
}
await page35.close()

// Stress: the 35 files plus 15 copies of readable Markdown files under new names = 50 files.
const tmp = join(tmpdir(), 'batch50')
rmSync(tmp, { recursive: true, force: true })
mkdirSync(tmp)
const paths50 = files.map((f) => join(DIR, f))
files
  .filter((f) => f.endsWith('.md'))
  .slice(0, 15)
  .forEach((f, i) => {
    const p = join(tmp, `copy-${i + 1}-${f}`)
    copyFileSync(join(DIR, f), p)
    paths50.push(p)
  })
const page50 = await browser.newPage()
const r50 = await run(page50, paths50)
await browser.close()

const pct = (a: number, b: number) => `${a}/${b}`
const md = `# Batch QA (SPRINT3 task 2)

Run on ${new Date().toISOString().slice(0, 10)} with \`scripts/batch-qa.ts\` through the real UI (Chromium, headless, this build).
Files: \`eval/fixtures/batch35\` (synthetic, made by \`scripts/fixtures/make_batch35.py\`). The clause texts were written
with the rules in view, so this measures the batch flow (speed, memory, errors, export), not accuracy on unseen drafting.
Checks run without AI, so a clause with a matching passage shows as "Partly found", never "Found in text".

## 35 files

- Files: ${r35.files}; rows in the table: ${r35.rows}; unreadable files reported: ${r35.errors.length}.
- Shown on screen: "${r35.measured}"
- Wall time from click to table: ${r35.seconds.toFixed(1)} s. JS heap after the run: ${r35.heapMb ?? 'n/a'} MB.
- Requests outside the site: ${r35.external.length}.
- Missing clauses reported as "Not found in text": ${pct(detected, missingTotal)}.
- Present clauses wrongly reported as "Not found in text": ${pct(falseAlarms, presentTotal)}.

Unreadable files, as shown:
${r35.errors.map((e) => `- ${e}`).join('\n')}

Missed (missing in the key, not reported as not found):
${misses.length ? misses.map((m) => `- ${m}`).join('\n') : '- none'}

False alarms:
${alarms.length ? alarms.map((m) => `- ${m}`).join('\n') : '- none'}

## 50 files (stress)

- Files: ${r50.files}; rows: ${r50.rows}; unreadable: ${r50.errors.length}.
- Shown on screen: "${r50.measured}"
- Wall time: ${r50.seconds.toFixed(1)} s. JS heap after the run: ${r50.heapMb ?? 'n/a'} MB.
- Requests outside the site: ${r50.external.length}.
`
writeFileSync('docs/BATCH_QA.md', md)
process.stdout.write(md)
