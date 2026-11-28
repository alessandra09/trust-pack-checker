import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

// SPRINT3 task 6: the vendor review exports a Word report with comments, without any outside request.
test('vendor sample exports a Word report', async ({ page, baseURL }) => {
  const external: string[] = []
  page.on('request', (req) => {
    if (!req.url().startsWith(baseURL ?? '')) external.push(req.url())
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Or try the vendor sample' }).click()
  await page.getByText('Export', { exact: true }).click()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Report (Word, with comments)' }).click(),
  ])
  expect(download.suggestedFilename()).toMatch(/^report-\d{4}-\d{2}-\d{2}\.docx$/)
  const bytes = await readFile((await download.path()) ?? '')
  expect(bytes.subarray(0, 2).toString()).toBe('PK')
  expect(external).toEqual([])
})
