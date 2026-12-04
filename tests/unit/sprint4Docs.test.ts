import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// SPRINT4 tasks 4 and 5: the files exist, use none of the banned words and claim no savings.
const FILES = [
  'docs/pilot-kit/10_offer_sheet.html',
  'docs/pilot-kit/11_reply_how_much.md',
  'docs/pilot-kit/12_invoice_template.html',
  'docs/pilot-kit/CASE_TEMPLATE.md',
  'docs/legal-drafts/README.md',
  'docs/legal-drafts/PAID_REVIEW_TERMS.md',
  'docs/legal-drafts/PAID_REVIEW_PRIVACY.md',
  'docs/OWNER_TODO.md',
]
const BANNED = [/\bcompliant\b/i, /\bcertified\b/i, /\bsafe\b/i, /\bguaranteed\b/i, /\bapproved\b/i]
const SAVINGS = [
  /\bsav(e|es|ed|ing)\b[^.]{0,30}\b(time|hours?|minutes|money|days)\b/i,
  /\b(faster|quicker)\b/i,
  /\b\d+\s?%/,
  /\b(accuracy|accurate)\b/i,
]

describe('SPRINT4 documents', () => {
  for (const f of FILES)
    it(`${f} exists, no banned words, no savings or accuracy claims`, () => {
      expect(existsSync(f)).toBe(true)
      // Field names in code spans (`approved`, from the spec) and CSS are not copy.
      const text = readFileSync(f, 'utf8')
        .replace(/<style>[\s\S]*?<\/style>/g, '')
        .replace(/`[^`]*`/g, '')
      for (const w of [...BANNED, ...SAVINGS]) expect(text).not.toMatch(w)
    })

  it('every price in the offer material says "from"', () => {
    for (const f of ['docs/pilot-kit/10_offer_sheet.html', 'docs/pilot-kit/11_reply_how_much.md']) {
      const text = readFileSync(f, 'utf8').replace(/<[^>]+>/g, ' ')
      for (const m of text.matchAll(/EUR\s?\d+/g))
        expect(text.slice(Math.max(0, (m.index ?? 0) - 6), m.index)).toMatch(/from\s*$/)
    }
  })

  it('the paid review terms mark liability for a lawyer and leave refunds to the owner', () => {
    const terms = readFileSync('docs/legal-drafts/PAID_REVIEW_TERMS.md', 'utf8')
    expect(terms).toContain('TO BE REVIEWED BY A LAWYER')
    expect(terms).toMatch(/Refund policy: \[OWNER TO FILL/)
  })

  it('the owner to-do list asks the exact questions', () => {
    const todo = readFileSync('docs/OWNER_TODO.md', 'utf8')
    for (const q of ['retention', 'refund', 'lawyer', '20 rules'])
      expect(todo.toLowerCase()).toContain(q)
  })
})
