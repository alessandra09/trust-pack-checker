import { expect, test, type Locator, type Page } from '@playwright/test'

// Owner's iPhone review (2026-12-01): Chromium passed while iPhone Safari showed a blank header
// button and a doubled quote line. These checks run in every project, WebKit included (iPhone and
// desktop Safari), in light and dark, at 360, 390, 768 and 1280 px. Screenshots go to
// test-results/visual/ for review; they are not compared pixel by pixel.
const WIDTHS = [360, 390, 768, 1280]
const SCHEMES = ['light', 'dark'] as const

type Rgba = [number, number, number, number]

/** Text colour, its fill colour and the first opaque background behind the element. */
async function colours(el: Locator): Promise<{ fg: Rgba; fill: Rgba; bg: Rgba }> {
  return el.evaluate((node) => {
    const parse = (c: string): Rgba => {
      const m = c.match(/[\d.]+/g)?.map(Number) ?? []
      return [m[0] ?? 0, m[1] ?? 0, m[2] ?? 0, m[3] ?? 1]
    }
    const s = getComputedStyle(node)
    let bg: Rgba = [255, 255, 255, 1]
    for (let e: Element | null = node; e; e = e.parentElement) {
      const c = parse(getComputedStyle(e).backgroundColor)
      if (c[3] > 0.5) {
        bg = c
        break
      }
    }
    const fill = s.getPropertyValue('-webkit-text-fill-color') || s.color
    return { fg: parse(s.color), fill: parse(fill), bg }
  })
}

function contrast(a: Rgba, b: Rgba): number {
  const lum = ([r, g, b2]: Rgba) =>
    [r, g, b2]
      .map((v) => v / 255)
      .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
      .reduce((n, v, i) => n + v * ([0.2126, 0.7152, 0.0722][i] ?? 0), 0)
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p) as [number, number]
  return (x + 0.05) / (y + 0.05)
}

/** Pixels in the element's screenshot that differ clearly from its background: the painted label. */
async function inkPixels(page: Page, el: Locator, bg: Rgba): Promise<number> {
  const png = await el.screenshot()
  return page.evaluate(
    async ({ b64, bg }) => {
      const img = new Image()
      img.src = `data:image/png;base64,${b64}`
      await img.decode()
      const c = document.createElement('canvas')
      c.width = img.width
      c.height = img.height
      const ctx = c.getContext('2d')
      if (!ctx) return 0
      ctx.drawImage(img, 0, 0)
      const d = ctx.getImageData(0, 0, c.width, c.height).data
      let n = 0
      for (let i = 0; i < d.length; i += 4) {
        const diff =
          Math.abs((d[i] ?? 0) - bg[0]) +
          Math.abs((d[i + 1] ?? 0) - bg[1]) +
          Math.abs((d[i + 2] ?? 0) - bg[2])
        if (diff > 150) n++
      }
      return n
    },
    { b64: png.toString('base64'), bg },
  )
}

for (const scheme of SCHEMES)
  test(`header CTA label is painted and readable (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme })
    await page.goto('/')
    await page.locator('#final-cta-title').scrollIntoViewIfNeeded()
    const cta = page.locator('header .header-cta')
    await expect(cta).toBeVisible()
    await expect(cta).toHaveText('Free review')
    const { fg, fill, bg } = await colours(cta)
    expect(fg[3], 'text colour is not transparent').toBeGreaterThan(0.9)
    expect(fill[3], '-webkit-text-fill-color is not transparent').toBeGreaterThan(0.9)
    expect(contrast(fill, bg)).toBeGreaterThanOrEqual(4.5)
    // A black or empty box instead of the label would leave no text-coloured pixels.
    expect(await inkPixels(page, cta, bg)).toBeGreaterThan(40)
  })

test('no visible text sits on a background of its own colour', async ({ page }) => {
  for (const scheme of SCHEMES) {
    await page.emulateMedia({ colorScheme: scheme })
    await page.goto('/')
    const low = await page.evaluate(() => {
      const parse = (c: string) => (c.match(/[\d.]+/g) ?? []).map(Number)
      const bad: string[] = []
      for (const el of document.querySelectorAll<HTMLElement>(
        'header a, header button, .btn-primary, .btn-secondary, .status-chip',
      )) {
        const r = el.getBoundingClientRect()
        if (!r.width || getComputedStyle(el).visibility === 'hidden' || !el.textContent?.trim())
          continue
        const fg = parse(getComputedStyle(el).color)
        let bg = [255, 255, 255, 1]
        for (let e: Element | null = el; e; e = e.parentElement) {
          const c = parse(getComputedStyle(e).backgroundColor)
          if ((c[3] ?? 1) > 0.5) {
            bg = c
            break
          }
        }
        const same = [0, 1, 2].every((i) => Math.abs((fg[i] ?? 0) - (bg[i] ?? 0)) < 40)
        if (same || (fg[3] ?? 1) < 0.5) bad.push(el.textContent.trim().slice(0, 30))
      }
      return bad
    })
    expect(low, scheme).toEqual([])
  }
})

test('hero quote is one text layer with the highlight as its background', async ({ page }) => {
  await page.goto('/')
  const quote = page.locator('.hero-evidence-quote')
  await expect(quote).toContainText('Northwind is the processor of')
  // Exactly one copy of the quoted words in the card, and the highlight is a background image.
  expect(await quote.locator('text=Northwind is the processor of').count()).toBe(1)
  const hl = quote.locator('.quote-hl')
  await expect(hl).toHaveCount(1)
  const s = await hl.evaluate((e) => {
    const c = getComputedStyle(e)
    const before = getComputedStyle(e, '::before').content
    const after = getComputedStyle(e, '::after').content
    return { image: c.backgroundImage, before, after, shadow: c.textShadow }
  })
  expect(s.image).toContain('linear-gradient')
  expect(['none', 'normal', '']).toContain(s.before)
  expect(['none', 'normal', '']).toContain(s.after)
  expect(s.shadow).toBe('none')
})

test('byline: only the name is a link; owner photo is a 96 or 120 px rounded square', async ({
  page,
}) => {
  await page.goto('/')
  const byline = page.locator('.hero-byline')
  await expect(byline.locator('a')).toHaveCount(1)
  await expect(byline.locator('a')).toHaveText('Oleksandra Hordieieva')
  const img = page.locator('.owner-photo img')
  await img.scrollIntoViewIfNeeded()
  const box = await img.evaluate((e) => {
    const s = getComputedStyle(e)
    return {
      w: e.getBoundingClientRect().width,
      r: s.borderTopLeftRadius,
      b: s.borderTopWidth,
      fit: s.objectFit,
    }
  })
  expect([96, 120]).toContain(Math.round(box.w))
  expect(box).toMatchObject({ r: '12px', b: '1px', fit: 'cover' })
})

for (const scheme of SCHEMES)
  for (const width of WIDTHS)
    test(`landing ${scheme} ${width}px: no horizontal scroll, screenshot`, async ({
      page,
    }, info) => {
      await page.setViewportSize({ width, height: width < 768 ? 844 : 900 })
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' })
      await page.goto('/')
      await page.evaluate(() => document.fonts.ready)
      const sw = await page.evaluate(() => document.documentElement.scrollWidth)
      expect(sw).toBeLessThanOrEqual(width + 1)
      await page.screenshot({
        path: `test-results/visual/${info.project.name}-${scheme}-${width}.png`,
      })
    })
