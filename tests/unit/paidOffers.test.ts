import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { parseFlag, PAID_OFFERS_VISIBLE } from '../../src/app/flags.ts'
import { priceLabel, reviewMailto } from '../../src/app/reviewRequest.ts'
import { offers } from '../../src/data/load.ts'
import { SiteFooterLinks } from '../../src/pages/Layout.tsx'
import { ReviewPage } from '../../src/pages/ReviewPage.tsx'
import { staticPages } from '../../src/pages/registry.tsx'
import { CostsBlock } from '../../src/components/TrustBlocks.tsx'
import { ModeScreen } from '../../src/screens/ModeScreen.tsx'

// SPRINT4 section 2: the safety switch. Off (the default) = the site as it was on 2026-12-04.
const noop = () => {}
const landing = (paid: boolean) =>
  renderToString(createElement(ModeScreen, { onMode: noop, onSample: noop, onBatch: noop, paid }))
const baseline = (name: string) => readFileSync(`tests/unit/baseline/${name}`, 'utf8')
const PRICE = /\b(EUR|€|USD|\$)\s?\d/

describe('PAID_OFFERS_VISIBLE flag', () => {
  // The landing's AI Act timeline counts days to the next date, so the baseline (taken on
  // 2026-12-04) only matches on that day. Pin the clock to it (bug found 2026-12-05: this test
  // failed every day after the baseline was taken).
  beforeAll(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-04T12:00:00'))
  })
  afterAll(() => {
    vi.useRealTimers()
  })
  it('is on only for the exact text "true", and off by default', () => {
    expect(parseFlag('true')).toBe(true)
    for (const v of [undefined, '', 'false', '1', 'TRUE', 'yes']) expect(parseFlag(v)).toBe(false)
    expect(PAID_OFFERS_VISIBLE).toBe(parseFlag(process.env.PAID_OFFERS_VISIBLE))
  })

  it('off: landing page and footer are byte for byte the live versions', () => {
    expect(landing(false)).toBe(baseline('landing-off.html'))
    expect(renderToString(createElement(SiteFooterLinks, { paid: false }))).toBe(
      baseline('footer-off.html'),
    )
    expect(landing(false)).not.toMatch(PRICE)
    expect(landing(false)).not.toContain('review/')
  })

  it('off: no /review page is built', () => {
    expect(staticPages(false, []).map((p) => p.id)).not.toContain('review')
  })

  it('on: landing shows the paid reviews link and the "from" price', () => {
    const html = landing(true)
    expect(html).toContain('/review/')
    expect(html).toContain('Paid reviews')
    expect(html).toContain('Paid reviews start from EUR 149 per document.')
    expect(html).toContain('written permission to quote you')
    // The single primary button rule: the hero keeps one primary button.
    const hero = html.slice(0, html.indexOf('proof-strip'))
    expect(hero.match(/btn-primary/g)).toHaveLength(1)
  })

  it('on: landing and costs block snapshots', () => {
    expect(landing(true)).toMatchSnapshot()
    expect(renderToString(createElement(CostsBlock, { paid: true }))).toMatchSnapshot()
    expect(renderToString(createElement(CostsBlock, { paid: false }))).toMatchSnapshot()
  })

  it('on: footer links to /review and the page is built', () => {
    expect(renderToString(createElement(SiteFooterLinks, { paid: true }))).toContain('/review/')
    expect(staticPages(true, []).map((p) => p.id)).toContain('review')
  })
})

describe('/review page', () => {
  const page = (retentionConfirmed: boolean) =>
    renderToString(createElement(ReviewPage, { retentionConfirmed }))

  it('never shows a price without "from"', () => {
    for (const o of offers.offers) expect(priceLabel(o)).toMatch(/^from EUR \d+ /)
    const text = page(false).replace(/<[^>]+>/g, ' ')
    for (const m of text.matchAll(/EUR\s?\d+/g)) {
      const before = text.slice(Math.max(0, (m.index ?? 0) - 5), m.index)
      expect(before).toMatch(/from\s*$/)
    }
  })

  it('has one primary button, the disclaimers and the three offers', () => {
    const html = page(false)
    expect(html.match(/btn-primary/g)).toHaveLength(1)
    expect(html).toContain('Checklist-based review. Not legal advice. Not a certification.')
    for (const s of ['DPA review', 'Batch of 10', 'DPA readiness check']) expect(html).toContain(s)
    expect(html).toContain('from EUR 149 per document')
    expect(html).toContain('from EUR 590 for 10 documents')
    expect(html).toContain('from EUR 199 per document')
    expect(html).toContain('Report within 48 hours')
  })

  it('shows the retention promise only after the owner confirms it', () => {
    const promise = 'deleted after delivery'
    expect(offers.retentionConfirmed).toBe(false)
    expect(page(false)).not.toContain(promise)
    expect(page(true)).toContain(promise)
  })

  it('opens an email that asks for company, document type, count and deadline', () => {
    const url = reviewMailto('a@example.test')
    expect(url.startsWith('mailto:a@example.test?subject=DPA%20review%20request&body=')).toBe(true)
    const body = decodeURIComponent(url.split('body=')[1] ?? '')
    for (const f of ['Company:', 'Document type', 'Number of documents:', 'Deadline:'])
      expect(body).toContain(f)
  })
})
