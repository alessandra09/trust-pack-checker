import { describe, expect, it } from 'vitest'
import { aiVendor } from '../../src/data/load.ts'
import { evalAiVendor } from '../../eval/run-aivendor.ts'
import summary from '../../src/data/eval-summary.json'

// SPRINT3 task 3: AI vendor rules documented with sources, core only where tied to Art. 28, no verdicts.
const BANNED = /\b(compliant|certified|safe|guaranteed|approved)\b/i

describe('AI vendor addendum rules', () => {
  it('covers the nine topics, each with source and date', () => {
    expect(aiVendor.rules.map((r) => r.id)).toEqual([
      'AIV-TRAIN',
      'AIV-SUBPROC',
      'AIV-RETENTION',
      'AIV-LOCATION',
      'AIV-HUMAN',
      'AIV-INCIDENT',
      'AIV-AUDIT',
      'AIV-OPTOUT',
      'AIV-END',
    ])
    for (const r of aiVendor.rules) {
      expect(r.source).toMatch(/^https:\/\/gdpr-info\.eu\//)
      expect(r.lastVerified).toMatch(/^2026-/)
    }
  })

  it('calls a rule core only when it restates Art. 28', () => {
    for (const r of aiVendor.rules) {
      if (r.kind === 'core') expect(r.article).toMatch(/^Art\. 28\(/)
      else expect(r.article).toMatch(/context$/)
    }
  })

  it('uses no verdict words in anything shown', () => {
    for (const r of aiVendor.rules)
      expect(`${r.title} ${r.requirement} ${r.whyItMatters} ${r.suggestedAsk}`).not.toMatch(BANNED)
  })

  it('publishes the held-out result as measured, misses included', () => {
    const m = evalAiVendor('pack-v1')
    const pub = (id: string) => summary.noAi.find((x) => x.id === id)
    expect(pub('aiVendorMissing')).toMatchObject({ value: m.detected, total: m.missing, packs: 1 })
    expect(pub('aiVendorPresentKept')).toMatchObject({
      value: m.present - m.falseAlarms,
      total: m.present,
    })
    expect(
      pub('aiVendorMissing')
        ?.missed.map((x) => x.ref)
        .sort(),
    ).toEqual([...m.misses].sort())
  })
})
