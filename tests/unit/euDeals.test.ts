import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { buildPack } from '../../src/core/pack/pack.ts'
import { euDeals, sampleEuPack } from '../../src/data/load.ts'
import { euDealsMailto } from '../../src/app/reviewRequest.ts'
import { SiteFooterLinks } from '../../src/pages/Layout.tsx'
import { EuDealsPage, EuPackPage, euPrice } from '../../src/pages/EuDealsPage.tsx'
import { staticPages } from '../../src/pages/registry.tsx'
import { ReviewPage } from '../../src/pages/ReviewPage.tsx'

// SPRINT4 task 8: Procurement Readiness Pack page and sample pack.
const BANNED = [
  /\bverified\b/i,
  /\bcompliant\b/i,
  /\bcertified\b/i,
  /\bguaranteed\b/i,
  /\bsafe\b/i,
  /\bapproved\b/i,
  /\bexpert(ise)?\b/i,
]
const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&#x27;|&#39;/g, "'")
const offer = () => renderToString(createElement(EuDealsPage))
const sample = () => renderToString(createElement(EuPackPage, {}))

describe('/eu-deals behind the flag', () => {
  it('flag off: no page, no link', () => {
    const ids = staticPages(false, []).map((p) => p.id)
    expect(ids).not.toContain('euDeals')
    expect(ids).not.toContain('euPack')
    expect(renderToString(createElement(SiteFooterLinks, { paid: false }))).not.toContain(
      'eu-deals',
    )
  })

  it('flag on: both pages, linked from /review', () => {
    const ids = staticPages(true, []).map((p) => p.id)
    expect(ids).toEqual(expect.arrayContaining(['euDeals', 'euPack']))
    expect(renderToString(createElement(ReviewPage, {}))).toContain('/eu-deals/')
  })
})

describe('offer page', () => {
  it('has the problem sentence, the "from" price, the disclaimer and one primary button', () => {
    const html = offer()
    expect(text(html)).toContain(
      "Your EU client's procurement team is waiting for your data protection paperwork.",
    )
    expect(euPrice()).toBe('from USD 250 for the first pilot clients, then from USD 400')
    expect(text(html)).toContain(euPrice())
    for (const m of text(html).matchAll(/USD\s?\d+/g))
      expect(text(html).slice(Math.max(0, (m.index ?? 0) - 5), m.index)).toMatch(/from\s*$/)
    expect(html.match(/btn-primary/g)).toHaveLength(1)
    expect(text(html)).toContain('Not a security audit.')
    expect(text(html)).toContain('Checklist-based review. Not legal advice. Not a certification.')
    expect(text(html)).toContain('3 to 5 working days')
  })

  it('opens a prefilled pilot email', () => {
    expect(euDealsMailto('a@example.test')).toMatch(
      /^mailto:a@example\.test\?subject=Procurement%20Readiness%20Pack%20pilot%20request&body=/,
    )
  })

  it('uses none of the banned words, on the offer page and the sample', () => {
    for (const html of [offer(), sample()])
      for (const w of BANNED) expect(text(html)).not.toMatch(w)
  })
})

describe('sample pack', () => {
  const pack = buildPack(sampleEuPack, euDeals)

  it('is labelled synthetic at the top and bottom', () => {
    expect(sampleEuPack.synthetic).toBe(true)
    expect(sample().split('Synthetic sample, not a real client.').length - 1).toBe(2)
  })

  it('answers only from supplied facts; everything else is a gap', () => {
    const supplied = new Set([
      ...Object.values(sampleEuPack.facts).map((f) => f.text),
      ...Object.values(sampleEuPack.ropa).map((f) => f.text),
    ])
    for (const c of [...pack.ropa.map((r) => r.value), ...pack.answers.map((a) => a.answer)]) {
      if (c.gap) expect(c.text).toBe('To be confirmed by your technical team')
      else expect(supplied.has(c.text)).toBe(true)
    }
    const missing = euDeals.questions.filter((q) => !sampleEuPack.facts[q.fact])
    expect(pack.answers.filter((a) => a.answer.gap)).toHaveLength(missing.length)
    expect(missing.length).toBeGreaterThan(0)
  })

  it('the page shows exactly the pack the client receives', () => {
    const html = text(sample())
    for (const a of pack.answers) {
      expect(html).toContain(a.question)
      expect(html).toContain(a.answer.text)
    }
    for (const r of pack.register) expect(html).toContain(r.name)
    expect(html).toContain(`Gaps to confirm: ${pack.gaps}`)
  })

  it('a register entry without a safeguard shows a gap, never a guess', () => {
    const mailwick = pack.register.find((r) => r.name.startsWith('Mailwick'))
    expect(mailwick?.cells.safeguard?.gap).toBe(true)
  })

  it('a client who supplied nothing gets only gaps', () => {
    const empty = buildPack({ ...sampleEuPack, ropa: {}, facts: {}, subprocessors: [] }, euDeals)
    expect(empty.answers.every((a) => a.answer.gap)).toBe(true)
    expect(empty.ropa.every((r) => r.value.gap)).toBe(true)
  })
})
