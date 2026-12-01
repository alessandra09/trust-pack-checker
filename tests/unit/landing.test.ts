import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { verifyQuote } from '../../src/core/llm/verifyQuote.ts'
import en from '../../src/i18n/en.json'

// The landing page shows a sample quote as "Found in text": it must really be in the sample DPA.
describe('landing example', () => {
  it('quotes the synthetic sample DPA verbatim', () => {
    const dpa = readFileSync('eval/packs/pack-c/docs/dpa.md', 'utf8')
    expect(verifyQuote(en['bento.evidence.quote'], dpa)).toBe(true)
  })
})

// Owner, 2026-12-01: the same rule counts everywhere, and every red flag points to a real check.
describe('rule counts and red flags', () => {
  it('README states the counts the data file has', async () => {
    const { RULE_COUNTS } = await import('../../src/data/load.ts')
    const readme = readFileSync('README.md', 'utf8')
    expect(readme).toContain(
      `${RULE_COUNTS.core} Art. 28 checks + ${RULE_COUNTS.practice} good practice checks`,
    )
    expect(en['proof.rules']).toBe('{core} Art. 28 checks + {practice} good practice checks')
  })

  it('every red flag links to an existing Art. 28 check', async () => {
    const { art28, redFlags } = await import('../../src/data/load.ts')
    for (const f of redFlags.flags) expect(art28.rules.map((r) => r.id)).toContain(f.ruleId)
  })
})
