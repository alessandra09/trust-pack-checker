import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

// SPRINT3 task 3: the AI vendor addendum check is an optional tab in vendor mode, off until run.
test('AI vendor addendum check is off by default, labelled, and axe clean', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.getByRole('button', { name: 'Or try the vendor sample' }).click()
  await page.getByRole('tab', { name: 'AI vendor addendum (optional)' }).click()
  await expect(page.getByRole('heading', { name: 'AI vendor addendum check' })).toBeVisible()
  await expect(page.getByText('Art. 28 requirement', { exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Run the AI vendor addendum check' }).click()
  await expect(page.locator('ol > li.panel')).toHaveCount(9)
  await expect(page.getByText('Art. 28 requirement', { exact: true })).toHaveCount(4)
  await expect(
    page.getByText('Good practice, not a legal requirement', { exact: true }),
  ).toHaveCount(5)
  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze()
  expect(axe.violations).toEqual([])
})
