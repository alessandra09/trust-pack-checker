import { expect, test, type Page } from '@playwright/test'

// Owner's design motion task: every animation the browser runs on the landing page and the results
// screen lasts at most 400 ms, and reduced motion turns all of it off without hiding content.
const MAX_MS = 400

async function longest(page: Page): Promise<string[]> {
  return page.evaluate((max) => {
    return document.getAnimations().flatMap((a) => {
      const t = a.effect?.getComputedTiming()
      const ms = Number(t?.duration ?? 0)
      const name = a instanceof CSSAnimation ? a.animationName : 'transition'
      return t?.iterations === Infinity || ms > max ? [`${name}: ${ms} ms`] : []
    })
  }, MAX_MS)
}

test('landing: no animation runs longer than 400 ms, sections reveal on scroll', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page.locator('h1')).toBeVisible()
  expect(await longest(page)).toEqual([])
  const last = page.locator('.reveal').last()
  await expect(last).not.toHaveClass(/is-visible/)
  // Bug fix (owner's phone, 2026-11-30): sections below the fold were opacity 0 until scrolled to,
  // so an iOS full-page screenshot showed a huge empty gap. They must be visible before revealing.
  const faded = await page
    .locator('.reveal')
    .evaluateAll((els) => els.filter((e) => getComputedStyle(e).opacity !== '1').length)
  expect(faded).toBe(0)
  await last.scrollIntoViewIfNeeded()
  await expect(last).toHaveClass(/is-visible/)
  expect(await longest(page)).toEqual([])
})

test('results: rows arrive one by one, each animation within 400 ms', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Try with sample data' }).click()
  const rows = page.locator('li.row-in')
  await expect(rows.first()).toBeVisible()
  const delays = await rows.evaluateAll((els) =>
    els.slice(0, 4).map((e) => getComputedStyle(e).animationDelay),
  )
  expect(delays).toEqual(['0s', '0.1s', '0.2s', '0.3s'])
  expect(await longest(page)).toEqual([])
  await expect(rows).toHaveCount(0, { timeout: 3000 })
})

test('reduced motion: content is shown at once and nothing animates', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.locator('h1')).toBeVisible()
  const hidden = await page
    .locator('.reveal')
    .evaluateAll((els) => els.filter((e) => getComputedStyle(e).opacity !== '1').length)
  expect(hidden).toBe(0)
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
  await page.getByRole('button', { name: 'Try with sample data' }).click()
  await expect(page.locator('[data-item-id]').first()).toBeVisible()
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
})
