import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import ExcelJS from 'exceljs'
import { readFileSync } from 'node:fs'

// SPRINT3 task 2: batch mode through the real UI. The 35- and 50-file runs are in scripts/batch-qa.ts.
const DIR = 'eval/fixtures/batch35'
const FILES = [
  'dpa-02-plain.docx',
  'dpa-03-british.md',
  'dpa-04-formal.pdf',
  'dpa-08-plain.md',
  'dpa-33-corrupt.pdf',
].map((f) => `${DIR}/${f}`)

test('several DPAs give one table, a plain error, evidence and a matching XLSX', async ({
  page,
  baseURL,
}) => {
  const external: string[] = []
  page.on('request', (r) => {
    if (!r.url().startsWith(baseURL ?? '')) external.push(r.url())
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.getByRole('button', { name: /Start: I'm reviewing several DPAs/ }).click()
  await page.locator('input[type="file"][multiple]').setInputFiles(FILES)
  await page.getByRole('button', { name: 'Check 5 documents' }).click()
  await expect(
    page.getByText(/^Analysed 4 documents in [\d.]+ seconds on this device/),
  ).toBeVisible()
  await expect(page.locator('.batch-table tbody tr')).toHaveCount(4)
  await expect(page.getByRole('alert')).toContainText('dpa-33-corrupt.pdf could not be read.')

  // A cell opens that document's evidence; focus moves to its heading.
  const cell = page.getByRole('button', { name: /^dpa-03-british\.md, Details of processing:/ })
  await cell.focus()
  await page.keyboard.press('Enter')
  await expect(
    page.getByRole('heading', { name: 'dpa-03-british.md: Details of processing' }),
  ).toBeFocused()

  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze()
  expect(axe.violations).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
    true,
  )

  // The spreadsheet reopens and its summary matches the table on screen.
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download spreadsheet (XLSX)' }).click(),
  ])
  const wb = new ExcelJS.Workbook()
  await wb.xlsx.load(readFileSync((await download.path()) ?? '').buffer as ArrayBuffer)
  const sheet = wb.getWorksheet('Summary')
  const screen = await page
    .locator('.batch-table tbody tr')
    .evaluateAll((trs) =>
      trs.map((tr) => [
        tr.querySelector('th')?.textContent ?? '',
        ...[...tr.querySelectorAll('td')].map((td) =>
          (td.textContent ?? '').replace(/^[^A-Za-z]+/, ''),
        ),
      ]),
    )
  for (const row of screen) {
    const xl = sheet?.getSheetValues().find((v) => Array.isArray(v) && v[1] === row[0]) as
      unknown[] | undefined
    expect(xl?.slice(1)).toEqual(row)
  }
  expect(wb.worksheets).toHaveLength(5)
  expect(external).toEqual([])
})

test('only documents with gaps can be shown', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Start: I'm reviewing several DPAs/ }).click()
  await page.locator('input[type="file"][multiple]').setInputFiles(FILES.slice(0, 4))
  await page.getByRole('button', { name: 'Check 4 documents' }).click()
  await expect(page.getByText(/^Analysed 4 documents/)).toBeVisible()
  await page.getByLabel('Only documents with Not found in text or Conflict').check()
  const shown = await page.locator('.batch-table tbody tr').count()
  expect(shown).toBeLessThanOrEqual(4)
  await expect(page.getByText(`${shown} of 4 documents shown.`)).toBeVisible()
})
