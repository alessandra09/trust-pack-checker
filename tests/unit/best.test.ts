import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { bestSentence, sentences } from '../../src/core/qa/best.ts'

describe('bestSentence (no-AI "Best passage found")', () => {
  it('picks the sentence that shares the most question words, as an exact substring', () => {
    const text =
      'Northwind keeps logs for 90 days. Northwind shall notify the Customer of a personal data breach without undue delay. Annex 2 lists the measures.'
    const s = bestSentence('How quickly do you notify customers of a personal data breach?', text)
    expect(s).toBe(
      'Northwind shall notify the Customer of a personal data breach without undue delay.',
    )
    expect(text.includes(s ?? '-')).toBe(true)
  })

  it('returns undefined when no sentence shares a meaningful word', () => {
    expect(bestSentence('Encryption at rest?', 'The parties sign this agreement.')).toBeUndefined()
  })

  it('drops markdown heading marks from the sample files', () => {
    expect(sentences('## 8. Personal data breaches\n8.1 Northwind shall notify.')[0]).toBe(
      '8. Personal data breaches',
    )
  })

  it('finds a sentence for the sample DPA', () => {
    const dpa = readFileSync('eval/packs/pack-c/docs/dpa.md', 'utf8')
    expect(bestSentence('Who is the controller and who is the processor?', dpa)).toContain(
      'controller',
    )
  })
})

describe('bestPassageIndex', () => {
  it('puts the passage with the closest sentence first, -1 when none matches', async () => {
    const { bestPassageIndex } = await import('../../src/core/qa/best.ts')
    const q = 'Are you acting as a processor or a controller?'
    expect(
      bestPassageIndex(q, [
        'PRIVACY NOTICE',
        'The Customer is the controller and Northwind is the processor.',
      ]),
    ).toBe(1)
    expect(bestPassageIndex(q, ['Nothing here.'])).toBe(-1)
  })
})
