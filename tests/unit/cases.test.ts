import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { approvedCases, cases } from '../../src/data/load.ts'
import { casesFileSchema, type Case } from '../../src/data/schemas.ts'
import { SiteFooterLinks } from '../../src/pages/Layout.tsx'
import { staticPages } from '../../src/pages/registry.tsx'

// SPRINT4 task 3: case studies stay invisible until a real, approved case exists.
const real: Case = {
  id: 'case-001',
  approved: true,
  clientType: 'DPO consultant, Germany',
  documents: 3,
  toolRunSeconds: 4.2,
  ownerReviewMinutes: 35,
  findings: [
    {
      check: 'Sub-processors',
      status: 'PARTIAL',
      quote: 'Annex 3 lists the sub-processors',
      page: 2,
    },
    { check: 'Audits', status: 'NOT_FOUND', quote: 'No audit clause in the document', page: 1 },
  ],
  nextStep: 'Sent three questions to the vendor before signing.',
  permissionRef: 'PRIVATE-REF-email-2027-01-12',
  date: '2027-01-12',
}

describe('cases.json', () => {
  it('is an empty list today and validates', () => {
    expect(JSON.parse(readFileSync('src/data/cases.json', 'utf8'))).toEqual([])
    expect(cases).toEqual([])
    expect(casesFileSchema.safeParse([real]).success).toBe(true)
  })

  it('rejects a case with one finding, a bad id or a quote without a permission date', () => {
    expect(
      casesFileSchema.safeParse([{ ...real, findings: real.findings.slice(0, 1) }]).success,
    ).toBe(false)
    expect(casesFileSchema.safeParse([{ ...real, id: 'Acme' }]).success).toBe(false)
    expect(
      casesFileSchema.safeParse([
        { ...real, quote: { text: 'Useful review, thanks.', name: 'A', role: 'DPO' } },
      ]).success,
    ).toBe(false)
  })
})

describe('cases page and link', () => {
  const footer = (has: boolean) => renderToString(createElement(SiteFooterLinks, { cases: has }))

  it('empty file: no page and no link anywhere', () => {
    expect(approvedCases()).toEqual([])
    expect(staticPages(false).map((p) => p.id)).not.toContain('cases')
    expect(staticPages(true).map((p) => p.id)).not.toContain('cases')
    expect(renderToString(createElement(SiteFooterLinks))).not.toMatch(/cases|Case studies/i)
  })

  it('a case without approval stays hidden', () => {
    const shown = approvedCases([{ ...real, approved: false }])
    expect(shown).toEqual([])
    expect(staticPages(false, shown).map((p) => p.id)).not.toContain('cases')
  })

  it('an approved case: page and link appear, permissionRef is never rendered', () => {
    const shown = approvedCases([real])
    const page = staticPages(false, shown).find((p) => p.id === 'cases')
    expect(page).toBeDefined()
    expect(footer(true)).toContain('Case studies')
    const html = renderToString(createElement('div', null, page?.render()))
    expect(html).toContain('DPO consultant, Germany')
    expect(html).toContain('Annex 3 lists the sub-processors')
    expect(html).toContain('p. 2')
    expect(html).not.toContain('PRIVATE-REF')
  })
})
