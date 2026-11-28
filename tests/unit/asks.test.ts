import { describe, expect, it } from 'vitest'
import { buildReport, whatToAsk } from '../../src/app/report.ts'
import { askPlainText, needsAsk } from '../../src/core/asks/asks.ts'
import { art28, art28Asks } from '../../src/data/load.ts'
import en from '../../src/i18n/en.json'

// SPRINT3 task 1 acceptance: every rule has every field, no verdict words, plain-text copy, never FOUND.
const BANNED = /\b(compliant|compliance|certified|safe|guaranteed|approved)\b/i
const labels = {
  title: en['asks.title'],
  why: en['asks.why'],
  ask: en['asks.ask'],
  draft: en['asks.draft'],
  fallback: en['asks.fallback'],
  disclaimer: en['asks.disclaimer'],
}

describe('What to ask for', () => {
  it('covers exactly the 20 Art. 28 rules, each with all fields', () => {
    expect(art28Asks.asks.map((a) => a.id).sort()).toEqual(art28.rules.map((r) => r.id).sort())
    expect(art28Asks.asks).toHaveLength(20)
    for (const a of art28Asks.asks) {
      for (const f of [a.why, a.ask, a.draftWording, a.fallback, a.source, a.lastVerified])
        expect(f.length).toBeGreaterThan(5)
      const sentences = (s: string) => s.split(/(?<=[.?!])\s+(?=[A-Z[])/).length
      expect(sentences(a.why)).toBe(1)
      expect(sentences(a.ask)).toBeLessThanOrEqual(2)
      expect(sentences(a.draftWording)).toBeGreaterThanOrEqual(1)
      expect(sentences(a.draftWording)).toBeLessThanOrEqual(4)
      expect(a.fallback.startsWith('Business choice:')).toBe(true)
    }
  })

  it('uses no verdict words', () => {
    expect(JSON.stringify(art28Asks)).not.toMatch(BANNED)
    expect(Object.values(labels).join(' ')).not.toMatch(BANNED)
  })

  it('never presents good practice as a legal requirement', () => {
    for (const r of art28.rules.filter((x) => x.class === 'practice')) {
      const a = art28Asks.asks.find((x) => x.id === r.id)
      expect(a?.draftWording).toMatch(/^Good practice/)
    }
  })

  it('is shown for PARTIAL, NOT_FOUND and CONFLICT, never for FOUND', () => {
    expect(needsAsk('FOUND')).toBe(false)
    expect(needsAsk('NEEDS_HUMAN')).toBe(false)
    for (const s of ['PARTIAL', 'NOT_FOUND', 'CONFLICT'] as const) expect(needsAsk(s)).toBe(true)
    expect(whatToAsk('A28-4', 'FOUND')).toBe('')
    expect(whatToAsk('A28-4', 'NOT_FOUND')).toContain(en['asks.disclaimer'])
  })

  it('copies plain text with the label and no markup', () => {
    const a = art28Asks.asks[0]
    if (!a) throw new Error('no asks')
    const text = askPlainText('Details of processing', a, labels)
    expect(text).not.toMatch(/[<>]/)
    expect(text).toContain(a.draftWording)
    expect(text.split('\n').at(-1)).toBe(en['asks.disclaimer'])
    expect(text).not.toContain('Business choice:')
  })

  it('appears in the HTML report for a missing clause', () => {
    const html = buildReport({
      analysis: {
        findings: [
          {
            id: 'A28-4',
            ruleId: 'A28-4',
            status: 'NOT_FOUND',
            evidence: [],
            candidates: [],
            reviewed: 'pending',
          },
        ],
        consistency: [],
        answers: {},
        questions: [],
        docNames: {},
      } as never,
      mode: 'client',
      documents: ['x.pdf'],
      date: '2026-11-28',
    })
    expect(html).toContain(en['asks.title'])
    expect(html).toContain(
      (art28Asks.asks.find((x) => x.id === 'A28-4')?.draftWording ?? 'missing').slice(0, 60),
    )
  })
})
