import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

// SPRINT3 task 1: the "What to ask for" panel under findings with something to fix.
// Clipboard permissions exist only in Chromium; WebKit runs the rest and leaves the read-back out.
test('a missing or partial clause offers "What to ask for", keyboard and axe clean', async ({
  page,
  context,
  browserName,
}) => {
  const canReadClipboard = browserName === 'chromium'
  if (canReadClipboard) await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.getByRole('button', { name: 'Or try the vendor sample' }).click()
  await page.getByRole('tab', { name: 'DPA check (Art. 28)' }).click()
  const list = page.getByRole('list', { name: 'DPA check (Art. 28)' })
  // Open a finding that is not "Found in text".
  await list
    .getByRole('button')
    .filter({ hasText: /Not found in text|Partly found|Conflict/ })
    .first()
    .click()
  const summary = page.locator('summary', { hasText: 'What to ask for' })
  await expect(summary).toBeVisible()
  await summary.focus()
  await page.keyboard.press('Enter')
  await expect(
    page.getByText('Draft wording for discussion. Not legal advice. Not yet reviewed by a lawyer.'),
  ).toBeVisible()
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
    .analyze()
  expect(results.violations).toEqual([])
  await page.getByRole('button', { name: 'Copy as text' }).click()
  if (!canReadClipboard) return
  const copied = await page.evaluate(() => navigator.clipboard.readText())
  expect(copied).toMatch(/^What to ask for: /)
  expect(copied).toContain('Draft wording:')
  expect(copied).not.toMatch(/[<>]/)
})

// FOUND never gets the panel: covered by tests/unit/asks.test.ts (the samples have no FOUND clause without AI).
