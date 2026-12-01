import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { MARK } from '../../src/components/BrandMark.tsx'
import { pickOwnerPhoto, OWNER_MIN_SOURCE_PX } from '../../src/core/owner/photo.ts'
import { quote } from '../../src/app/report.ts'

// Owner's brand pass and iPhone review (2026-12-01).
describe('brand', () => {
  it('the favicon is the same drawing as the logo, with a dark variant', () => {
    const svg = readFileSync('public/favicon.svg', 'utf8')
    for (const d of [MARK.page, MARK.ink, MARK.line]) expect(svg).toContain(`d="${d}"`)
    expect(svg).toContain('prefers-color-scheme:dark')
    expect(svg).not.toMatch(/gradient/i)
  })

  it('no gradients or glass in the brand tokens', () => {
    const tokens = readFileSync('src/styles/tokens.css', 'utf8')
    expect(tokens).not.toMatch(/gradient|backdrop-filter/)
  })

  it('the quote highlight is one text layer: a background, never a copy or box-decoration-break', () => {
    const css = readFileSync('src/index.css', 'utf8')
    const rule = /\n {2}\.quote-hl \{([^}]*)\}/.exec(css)?.[1] ?? ''
    expect(rule).toMatch(/background-image: linear-gradient/)
    expect(rule).not.toMatch(/box-decoration-break|content:/)
    const hero = readFileSync('src/components/HeroEvidence.tsx', 'utf8')
    expect(hero.match(/bento\.evidence\.quote/g)).toHaveLength(1)
  })

  it('the headline marker sweeps once, within 400 ms, in the theme marker colour', () => {
    const css = readFileSync('src/index.css', 'utf8')
    const rule = /\n {2}\.hl::before \{([^}]*)\}/.exec(css)?.[1] ?? ''
    expect(rule).toMatch(/background-color: var\(--marker\)/)
    expect(rule).toMatch(/animation: hl-sweep var\(--dur-slow\) var\(--ease\) 300ms 1 both/)
    expect(rule).toMatch(/skewX/)
  })

  it('report quotes carry a page tag first, like a footnote, and the report has the logo', () => {
    const html = quote({
      chunkId: 'c',
      docName: 'Acme DPA',
      page: 7,
      quote: 'only on documented instructions',
      verified: true,
    })
    expect(html).toContain('<span class="hl">“only on documented instructions”</span>')
    expect(html).toContain('<cite><b>p. 7</b> · Acme DPA</cite>')
    const sample = readFileSync('public/sample-report/index.html', 'utf8')
    expect(sample).toContain(`d="${MARK.page}"`)
  })
})

describe('owner photo', () => {
  const files = { 96: 'a.webp', 192: 'b.webp', 240: 'c.webp' }
  it('is shown when the source is at least 400 px and every size exists', () => {
    expect(pickOwnerPhoto({ sourceWidth: 800, sourceHeight: 1000 }, files)).toEqual({
      avatar: 'a.webp',
      small: 'b.webp',
      large: 'c.webp',
    })
  })
  it('is not rendered when the source is missing or smaller than 400 px', () => {
    expect(pickOwnerPhoto(undefined, files)).toBeNull()
    expect(
      pickOwnerPhoto({ sourceWidth: OWNER_MIN_SOURCE_PX - 1, sourceHeight: 1000 }, files),
    ).toBeNull()
    expect(pickOwnerPhoto({ sourceWidth: 800, sourceHeight: 1000 }, { 96: 'a.webp' })).toBeNull()
  })
  it('the shipped portrait passes', () => {
    const meta = JSON.parse(readFileSync('src/assets/owner/owner.json', 'utf8')) as {
      sourceWidth: number
      sourceHeight: number
    }
    expect(Math.min(meta.sourceWidth, meta.sourceHeight)).toBeGreaterThanOrEqual(400)
  })
})
