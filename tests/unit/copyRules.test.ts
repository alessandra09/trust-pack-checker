import { describe, expect, it } from 'vitest'
import en from '../../src/i18n/en.json'

// SPEC 11.5: banned words in UI copy.
const BANNED = [
  /\bcompliant\b/i,
  /\bcertified\b/i,
  /\bsafe\b/i,
  /\bguaranteed\b/i,
  /\bapproved\b/i,
  /AI-powered legal review/i,
]

// Typical AI-writing tells: hype words and em dashes. Plain, checkable wording only.
const AI_TELLS = [
  /—/,
  /\b(seamless(ly)?|leverag\w*|unlock\w*|empower\w*|robust|cutting-edge|game-changer|delve\w*)\b/i,
  /\b(revolutioni[sz]\w*|effortless(ly)?|supercharg\w*|elevat\w*|streamlin\w*|world-class)\b/i,
  /\b(state-of-the-art|next-gen\w*|best-in-class|peace of mind|in today's|look no further)\b/i,
  /\b100 ?%|\b(instantly|in seconds|AI-powered)\b/i,
]

describe('UI copy rules', () => {
  for (const [key, text] of Object.entries(en)) {
    it(`"${key}" uses no banned words`, () => {
      for (const word of BANNED) expect(text).not.toMatch(word)
      for (const tell of AI_TELLS) expect(text).not.toMatch(tell)
    })
  }

  it('takes counts from data, not from copy that can go stale', () => {
    expect(en['tested.intro']).toContain('{n}')
    expect(en['tested.intro']).not.toMatch(/\b(five|six|seven|eight|nine|ten|eleven|twelve)\b/i)
  })

  it('uses one quotation mark style', () => {
    for (const text of Object.values(en)) expect(text).not.toMatch(/[“”]/)
  })

  it('keeps the required disclaimers', () => {
    expect(en['footer.disclaimer']).toBe('Draft for human review. Not legal advice.')
    expect(en['footer.rulesNotReviewed']).toBe('Rules not yet reviewed by a lawyer.')
  })
})
