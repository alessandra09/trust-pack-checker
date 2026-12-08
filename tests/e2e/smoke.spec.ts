import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { settled } from './settle.ts'

test('landing page shows the headline and disclaimers', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Every answer comes with its proof.',
  )
  await expect(page.getByText('Draft for human review. Not legal advice.')).toBeVisible()
  await expect(page.getByText('Rules not yet reviewed by a lawyer.')).toBeVisible()
})

test('production build carries a strict CSP', async ({ page }) => {
  await page.goto('/')
  const csp = await page
    .locator('meta[http-equiv="Content-Security-Policy"]')
    .getAttribute('content')
  // Owner's decision 2026-12-08: AI drafting off by default, so only this origin is allowed.
  if (process.env.AI_DRAFTING_VISIBLE === 'true')
    expect(csp).toContain("connect-src 'self' https://api.anthropic.com")
  else expect(csp).toContain("connect-src 'self';")
})

test('no network requests leave the origin', async ({ page, baseURL }) => {
  const external: string[] = []
  page.on('request', (req) => {
    if (!req.url().startsWith(baseURL ?? '')) external.push(req.url())
  })
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  expect(external).toEqual([])
})

test('landing page has no axe violations', async ({ page }) => {
  await page.goto('/')
  await settled(page)
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
    .analyze()
  expect(results.violations).toEqual([])
})

async function axeClean(page: import('@playwright/test').Page) {
  await settled(page)
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
    .analyze()
  expect(results.violations).toEqual([])
}

test('upload screen has no axe violations', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /answering a questionnaire/ }).click()
  await expect(page.getByRole('heading', { name: 'Add your documents' })).toBeVisible()
  await axeClean(page)
})

test('sample data opens review with a conflict and no external requests', async ({
  page,
  baseURL,
}) => {
  const external: string[] = []
  page.on('request', (req) => {
    if (!req.url().startsWith(baseURL ?? '')) external.push(req.url())
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Try with sample data' }).click()
  await expect(page.locator('[data-item-id]').first()).toBeVisible()
  await page.getByRole('button', { name: /Q15/ }).click()
  await expect(page.getByText('These passages state different numbers.')).toBeVisible()
  await axeClean(page)
  await page.getByRole('tab', { name: /DPA check/ }).click()
  await page.locator('[data-item-id]').first().click()
  await axeClean(page)
  expect(external).toEqual([])
})

test('keyboard j/k moves selection and export downloads an XLSX copy', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Try with sample data' }).click()
  const first = page.locator('[data-item-id]').first()
  await expect(first).toBeVisible()
  await first.click()
  const before = await page.locator('[aria-current="true"]').getAttribute('data-item-id')
  await page.locator('body').press('j')
  const after = await page.locator('[aria-current="true"]').getAttribute('data-item-id')
  expect(after).not.toBe(before)
  await page.getByText('Export', { exact: true }).click()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: /Filled questionnaire/ }).click(),
  ])
  expect(download.suggestedFilename()).toMatch(/^questionnaire-draft-.*\.xlsx$/)
})

test('no CSP violations or console errors on load', async ({ page }) => {
  const errors: string[] = []
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 200))
  })
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  await page.evaluate(() => document.fonts.ready)
  expect(errors).toEqual([])
})

test('dark theme: landing and review have no axe violations', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/')
  await axeClean(page)
  await page.getByRole('button', { name: 'Try with sample data' }).click()
  await page.getByRole('button', { name: /Q15/ }).click()
  await axeClean(page)
})

test('reduced motion: no animations run', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const running = await page.evaluate(
    () => document.getAnimations().filter((a) => a.playState === 'running').length,
  )
  expect(running).toBe(0)
})

test('landing shows the author credit and a feedback email link', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('link', { name: /Oleksandra Hordieieva/ })).toHaveAttribute(
    'href',
    /linkedin\.com\/in\//,
  )
  await expect(page.getByRole('link', { name: "Tell me what's missing" })).toHaveAttribute(
    'href',
    /^mailto:/,
  )
})

test('landing offers a free pilot review and lists every measured miss', async ({ page }) => {
  await page.goto('/')
  const pilot = page.getByRole('link', { name: 'Email me instead' })
  await expect(pilot).toHaveAttribute('href', /^mailto:.*subject=Free%20pilot%20review%20request/)
  await expect(page.getByText('oleksandrahordieieva+pilot@gmail.com').first()).toBeVisible()
  await expect(
    page.getByText('Completeness check and draft, not legal advice.', { exact: false }),
  ).toBeVisible()
  await expect(page.getByText(/^Small sample: packs the checks had not seen/)).toBeVisible()
  await expect(page.locator('.stat-line')).toHaveCount(3)
  await expect(page.getByText('pack-h H06')).toBeHidden()
  await page.getByText('See all packs, misses and version history').click()
  await expect(
    page.getByRole('heading', { name: 'Where it works and where it misses' }),
  ).toBeVisible()
  await expect(page.getByText('pack-h H06')).toBeVisible()
  await expect(
    page.locator('#pilot').getByRole('link', { name: 'See a sample report' }),
  ).toHaveAttribute('href', /sample-report\/$/)
  await expect(
    page.getByRole('heading', { name: 'Advise clients on data protection?' }),
  ).toBeVisible()
  // Two cards, companies and consultants, one primary button each.
  await expect(page.locator('#pilot .tile')).toHaveCount(2)
  for (const card of await page.locator('#pilot .tile').all())
    await expect(card.locator('.btn-primary')).toHaveCount(1)
})

// Owner's conversion pass: two equal top buttons (sample report, free pilot), sample data third.
test('hero offers a sample report and a free pilot as equal buttons', async ({ page }) => {
  await page.goto('/')
  const report = page.locator('.hero-ctas').getByRole('link', { name: 'See a sample report' })
  const pilot = page.locator('.hero-ctas').getByRole('link', { name: 'Get my free review' })
  await expect(report).toHaveAttribute('href', /sample-report\/$/)
  await expect(pilot).toHaveAttribute('href', /pilot\/$/)
  const [a, b] = await Promise.all([report.boundingBox(), pilot.boundingBox()])
  expect(Math.round(a?.height ?? 0)).toBe(Math.round(b?.height ?? 1))
  expect(Math.round(a?.width ?? 0)).toBe(Math.round(b?.width ?? 1))
  await expect(page.getByRole('button', { name: 'Try with sample data' })).toHaveClass(/btn-link/)
})

test('hero loop: muted, paused under reduced motion, with a caption and a pause button', async ({
  page,
}) => {
  await page.goto('/')
  const video = page.getByTestId('hero-loop')
  await expect(video).toHaveJSProperty('muted', true)
  await expect(video).toHaveAttribute('poster', /\.webp$/)
  // Bug fix (owner's phone, 2026-11-30): a white box when autoplay is blocked. The poster is a real
  // image under the video, and the video only covers it once it plays.
  await expect(page.locator('.hero-loop-frame img')).toHaveAttribute('src', /\.webp$/)
  await expect(page.getByText(/^The real app on synthetic sample documents/)).toBeVisible()
  await expect(video).toHaveJSProperty('paused', false)
  await page.getByRole('button', { name: 'Pause' }).click()
  await expect(video).toHaveJSProperty('paused', true)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.reload()
  await expect(video).toHaveJSProperty('paused', true)
  await expect(video).toHaveCSS('opacity', '0')
  await expect(page.locator('.hero-loop-frame img')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Play' })).toBeVisible()
})

// DESIGN2 section 6, as changed by the owner's conversion pass: the hero has one primary button, and
// no screen shows more than the two pilot cards' primary buttons side by side. The sticky header
// button is left out here: it only shows once the hero buttons are off screen (tested below).
for (const width of [390, 1280]) {
  test(`landing shows few primary buttons per screen at ${width}px`, async ({ page, isMobile }) => {
    // A phone context keeps its device width; 1280 px is covered by the desktop projects.
    test.skip(isMobile && width > 768, 'desktop width on a phone emulation')
    await page.setViewportSize({ width, height: width < 768 ? 844 : 900 })
    await page.goto('/')
    const counts = await page.evaluate(() => {
      const h = window.innerHeight
      const primaries = [...document.querySelectorAll('main .btn-primary')].map((el) => {
        const r = el.getBoundingClientRect()
        return { top: r.top + window.scrollY, bottom: r.bottom + window.scrollY }
      })
      const out: number[] = []
      for (let y = 0; y < document.documentElement.scrollHeight; y += h / 4)
        out.push(primaries.filter((p) => p.bottom > y && p.top < y + h).length)
      return out
    })
    expect(counts[0]).toBe(1)
    expect(Math.max(...counts)).toBeLessThanOrEqual(2)
  })
}

test('landing and review have no axe violations in the dark theme', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
  await page.goto('/')
  await axeClean(page)
  await page.getByRole('button', { name: 'Try with sample data' }).first().click()
  await page.locator('[data-item-id]').first().click()
  await axeClean(page)
})

// SPRINT3 task 4: upfront costs, the person behind the tool, contact in header and footer, no fake quotes.
test('landing discloses costs and the person behind it, with no placeholder quotes', async ({
  page,
  isMobile,
}) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'What it costs' })).toBeVisible()
  await expect(page.getByText('The tool is free.', { exact: false })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Who is behind this' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'LinkedIn profile' })).toHaveAttribute(
    'href',
    /linkedin\.com\/in\//,
  )
  await expect(page.getByRole('heading', { name: 'On the web' })).toHaveCount(0)
  await expect(page.getByRole('img', { name: 'Portrait of Oleksandra Hordieieva' })).toBeVisible()
  // The header nav is hidden on phones by design; the footer email is there on every width.
  if (!isMobile)
    await expect(
      page
        .getByRole('navigation', { name: 'Site', exact: true })
        .getByRole('link', { name: 'Email', exact: true }),
    ).toHaveAttribute('href', 'mailto:oleksandrahordieieva+pilot@gmail.com')
  await expect(page.getByRole('link', { name: /^Email: oleksandrahordieieva/ })).toBeVisible()
})

test('the results screen shows the measured analysis time as a fact', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Try with sample data' }).first().click()
  await expect(
    page.getByText(
      /^Analysed in \d+\.\d seconds on this device\. A human review is still needed\.$/,
    ),
  ).toBeVisible()
})

// Redesign 2026-11-30: AI Act timeline from dates.json, header button once the hero buttons
// scroll away, closing call to action.
test('landing shows the AI Act timeline, a sticky header button and a closing call to action', async ({
  page,
}) => {
  await page.goto('/')
  const timeline = page.locator('.timeline')
  await expect(timeline.locator('li')).toHaveCount(4)
  await expect(timeline.locator('time').first()).toHaveAttribute('datetime', '2025-02-02')
  const headerCta = page.locator('header .header-cta')
  await expect(headerCta).toBeHidden()
  await page.locator('#final-cta-title').scrollIntoViewIfNeeded()
  await expect(headerCta).toBeVisible()
  await expect(headerCta).toHaveAttribute('href', /pilot\/$/)
  const final = page.locator('.final-ctas')
  await expect(final.getByRole('link', { name: 'Get my free review' })).toHaveAttribute(
    'href',
    /pilot\/$/,
  )
  await expect(final.getByRole('link', { name: 'See a sample report' })).toHaveAttribute(
    'href',
    /sample-report\/$/,
  )
})

// Typography and bug pass 2026-12-04: on a phone the review opens at the top (the first automatic
// selection no longer scrolls the page), the header brand and "Start over" do not touch, and every
// row shows its review state inside the screen.
test('review on a 360px phone opens at the top with nothing cut off', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'sets its own 360 px viewport')
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Try with sample data' }).first().click()
  await expect(page.locator('[data-item-id]').first()).toBeVisible()
  await settled(page)
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
  const brand = await page.locator('header').getByText('Trust Pack Checker').boundingBox()
  const restart = await page.getByRole('button', { name: 'Start over' }).boundingBox()
  expect((brand?.x ?? 0) + (brand?.width ?? 0) + 8).toBeLessThanOrEqual(restart?.x ?? 0)
  const state = await page.locator('[data-item-id]').first().locator('span').last().boundingBox()
  expect((state?.x ?? 0) + (state?.width ?? 0)).toBeLessThanOrEqual(360)
})
