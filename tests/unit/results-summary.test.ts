import { describe, expect, it } from 'vitest'
import { headlineStats } from '../../src/components/EvalResults.tsx'
import summary from '../../src/data/eval-summary.json'
import en from '../../src/i18n/en.json'

describe('results headline lines', () => {
  it('uses the same held-out numbers and pack counts as the data file', () => {
    const lines = headlineStats()
    expect(lines.map((l) => l.id)).toEqual(['missing', 'vendor', 'vendorClean'])
    for (const line of lines) {
      const m = summary.noAi.find((x) => x.id === line.id && x.group === 'new')
      expect(m).toBeDefined()
      expect(line.score).toBe(`${m?.value}/${m?.total}`)
      expect(line.packs).toMatch(new RegExp(`^${m?.packs} packs?$`))
    }
  })

  it('keeps one small-sample note next to the numbers', () => {
    expect(en['results.smallSample']).toContain('Small sample')
  })
})
