import type { Page } from '@playwright/test'

// Axe and layout checks must see the settled page: every landing section shown as if the reader had
// scrolled to it (useReveal), and every one-off animation finished. Nothing on the site loops.
export async function settled(page: Page) {
  await page.evaluate(() =>
    document
      .querySelectorAll('.reveal, [data-sweep]')
      .forEach((e) => e.classList.add('is-visible')),
  )
  await page.waitForFunction(() =>
    document.getAnimations().every((a) => a.playState === 'finished'),
  )
}
