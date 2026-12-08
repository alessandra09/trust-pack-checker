import { expect, test, type Page } from '@playwright/test'

// 2026-12-08 tester bug: the parsers and workers were fetched only when the first file was added,
// so with no network at that moment every file showed "could not be read". These are the acceptance
// tests from that report (TEST_REPORT.md). Chromium only: Playwright's offline switch and service
// workers are reliable there; WebKit has no service worker support in Playwright.
test.skip(({ browserName }) => browserName !== 'chromium', 'Chromium only')
test.use({ serviceWorkers: 'allow' })

const DPAS = ['eval/fixtures/batch35/dpa-02-plain.docx', 'eval/fixtures/batch35/dpa-04-formal.pdf']

/** First visit: the page loads, the service worker keeps its copy, the engine says Ready. */
async function firstVisit(page: Page) {
  await page.goto('/')
  await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready
    if (!navigator.serviceWorker.controller)
      await new Promise((r) => navigator.serviceWorker.addEventListener('controllerchange', r))
    return reg.active?.state
  })
}

async function checkBatch(page: Page, files: string[]) {
  await page.getByRole('button', { name: /Start: I'm reviewing several DPAs/ }).click()
  await page.locator('input[type="file"][multiple]').setInputFiles(files)
  await expect(page.getByRole('status').filter({ hasText: 'Ready' })).toBeVisible()
  await page.getByRole('button', { name: `Check ${files.length} documents` }).click()
}

test('1: fresh load, then offline, then a DPA check works', async ({ page, context }) => {
  await firstVisit(page)
  await context.setOffline(true)
  await checkBatch(page, DPAS)
  await expect(page.getByText(/^Analysed 2 documents in/)).toBeVisible()
  await expect(page.getByText(/could not be read/)).toHaveCount(0)
})

test('1b: one DPA in the questionnaire flow loads offline', async ({ page, context }) => {
  await firstVisit(page)
  await context.setOffline(true)
  await page.getByRole('button', { name: /answering a questionnaire/ }).click()
  const inputs = page.locator('input[type="file"]')
  await inputs.first().setInputFiles('tests/fixtures/pack-b-dpa.pdf')
  await inputs.last().setInputFiles('tests/fixtures/questionnaire.xlsx')
  await expect(page.getByText(/could not be read|components could not/)).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Check documents' })).toBeEnabled()
})

test('2: reload and a new tab while offline still work (service worker)', async ({
  page,
  context,
}) => {
  await firstVisit(page)
  await context.setOffline(true)
  await page.reload()
  await checkBatch(page, DPAS)
  await expect(page.getByText(/^Analysed 2 documents in/)).toBeVisible()
  const tab = await context.newPage()
  await tab.goto('/')
  await checkBatch(tab, DPAS)
  await expect(tab.getByText(/^Analysed 2 documents in/)).toBeVisible()
})

test.describe('3: a blocked chunk', () => {
  // Blocking needs the requests to reach the network, so no service worker copy here.
  test.use({ serviceWorkers: 'block' })
  test('shows the components error, never "could not be read"', async ({ page }) => {
    await page.route(/\/assets\/ingest-[\w-]+\.js$/, (r) => r.abort())
    await page.goto('/')
    await page.getByRole('button', { name: /Start: I'm reviewing several DPAs/ }).click()
    await page.locator('input[type="file"][multiple]').setInputFiles(DPAS)
    await expect(page.getByRole('alert')).toHaveText(
      'The tool components could not be loaded. Reload the page. If it keeps happening, tell the author.',
    )
    await expect(page.getByRole('button', { name: 'Check 2 documents' })).toBeDisabled()
    await expect(page.getByText(/could not be read/)).toHaveCount(0)

    await page.getByRole('button', { name: 'Back' }).click()
    await page.getByRole('button', { name: /answering a questionnaire/ }).click()
    await page
      .locator('input[type="file"]')
      .first()
      .setInputFiles(DPAS[0] ?? '')
    await expect(page.getByText(/could not be read/)).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Check documents' })).toBeDisabled()
  })
})

test('4: a PDF with no text layer gets the "no readable text" message', async ({ page }) => {
  await page.goto('/')
  await checkBatch(page, ['tests/fixtures/scanned.pdf', DPAS[0] ?? ''])
  await expect(page.getByRole('alert')).toContainText(
    'scanned.pdf: This PDF has no readable text (probably a scan). Use a text PDF or DOCX.',
  )
  await page.getByRole('button', { name: 'Back' }).click()
  await page.getByRole('button', { name: /answering a questionnaire/ }).click()
  await page.locator('input[type="file"]').first().setInputFiles('tests/fixtures/scanned.pdf')
  await expect(
    page.getByText('This PDF has no readable text (probably a scan). Use a text PDF or DOCX.'),
  ).toBeVisible()
})

test('4b: nothing readable is never shown as "Analysed 0 documents"', async ({ page }) => {
  await page.goto('/')
  await checkBatch(page, ['tests/fixtures/scanned.pdf', 'tests/fixtures/corrupt.pdf'])
  await expect(page.getByText('No document could be checked.')).toBeVisible()
  await expect(page.getByText(/Analysed 0/)).toHaveCount(0)
})

test('5: no request during a full run carries document content', async ({
  page,
  context,
  baseURL,
}) => {
  const seen: { method: string; url: string; body: string | null }[] = []
  context.on('request', (r) => seen.push({ method: r.method(), url: r.url(), body: r.postData() }))
  await firstVisit(page)
  await checkBatch(page, DPAS)
  await expect(page.getByText(/^Analysed 2 documents in/)).toBeVisible()
  // Every request is a GET for this site's own files, with no body; none names a document.
  for (const r of seen) {
    expect(r.method).toBe('GET')
    expect(r.body).toBeNull()
    expect(r.url.startsWith(baseURL ?? 'none') || r.url.startsWith('blob:')).toBe(true)
    expect(r.url).not.toMatch(/dpa-0[24]|processor|controller/i)
  }
})

test('6: works offline on a phone-width screen', async ({ page, context }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await firstVisit(page)
  await context.setOffline(true)
  await checkBatch(page, DPAS)
  await expect(page.getByText(/^Analysed 2 documents in/)).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
    true,
  )
})
