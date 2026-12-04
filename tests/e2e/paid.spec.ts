import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { settled } from './settle.ts'

// SPRINT4 safety switch, in the built site. The normal e2e run builds with the flag off; CI also
// builds with PAID_OFFERS_VISIBLE=true and runs this file again (see .github/workflows/ci.yml).
const PAID = process.env.PAID_OFFERS_VISIBLE === 'true'

async function axeClean(page: Page) {
  await settled(page)
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
    .analyze()
  expect(results.violations).toEqual([])
}

test.describe('paid offers off (default)', () => {
  test.skip(PAID, 'flag on')

  test('no /review page, no paid link, no prices, free pilot sample unchanged', async ({
    page,
  }) => {
    // No page is built (the preview server may answer with its fallback page instead of a 404).
    await page.goto('/review/')
    await expect(page.getByRole('heading', { name: 'Request a DPA review' })).toHaveCount(0)
    await page.goto('/')
    await expect(page.getByRole('link', { name: 'Paid reviews' })).toHaveCount(0)
    await expect(page.locator('body')).not.toContainText(/EUR \d/)
    await page.goto('/sample-report/')
    await expect(page.locator('body')).not.toContainText('Synthetic sample, not a real client')
    await page.goto('/eu-deals/')
    await expect(page.getByRole('heading', { name: 'Procurement Readiness Pack' })).toHaveCount(0)
  })
})

test.describe('paid offers on', () => {
  test.skip(!PAID, 'flag off')

  for (const width of [360, 768, 1280]) {
    test(`/review at ${width}px: one primary button per viewport, axe clean`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      await page.goto('/review/')
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Request a DPA review')
      await expect(page.locator('.btn-primary')).toHaveCount(1)
      const href = (await page.locator('.btn-primary').getAttribute('href')) ?? ''
      expect(href).toMatch(/^mailto:oleksandrahordieieva\+pilot@gmail\.com\?subject=DPA%20review/)
      await expect(
        page.getByText('Checklist-based review. Not legal advice. Not a certification.').first(),
      ).toBeVisible()
      await axeClean(page)
    })
  }

  test('landing: one text link to /review and the "from" price', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('link', { name: 'Paid reviews' }).first().click()
    await expect(page).toHaveURL(/\/review\/$/)
    await page.goto('/')
    await expect(page.getByText('Paid reviews start from EUR 149 per document.')).toBeAttached()
  })

  test('sample report: the paid sample, labelled, with a file to download', async ({ page }) => {
    await page.goto('/review/')
    await page.getByRole('link', { name: 'See a sample report' }).click()
    await expect(
      page.getByText('Reviewed by Oleksandra Hordieieva using Trust Pack Checker.'),
    ).toBeVisible()
    await expect(page.locator('.pagelabel')).toHaveCount(2)
    await page.goto('/review/')
    const download = page.waitForEvent('download')
    await page.getByRole('link', { name: 'Download the sample report (HTML)' }).click()
    expect((await download).suggestedFilename()).toBe('trust-pack-checker-sample-dpa-review.html')
  })

  for (const width of [360, 768, 1280]) {
    test(`/eu-deals and its sample pack at ${width}px: one primary button, axe clean`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 })
      await page.goto('/eu-deals/')
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Procurement Readiness Pack')
      await expect(page.locator('.btn-primary')).toHaveCount(1)
      const href = (await page.locator('.btn-primary').getAttribute('href')) ?? ''
      expect(href).toMatch(/^mailto:oleksandrahordieieva\+pilot@gmail\.com\?subject=Procurement/)
      await axeClean(page)
      await page.getByRole('link', { name: 'See a sample pack' }).click()
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(
        'Sample Procurement Readiness Pack',
      )
      await expect(page.getByText('To be confirmed by your technical team').first()).toBeVisible()
      await axeClean(page)
    })
  }
})
