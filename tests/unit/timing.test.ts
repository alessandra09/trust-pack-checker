import { describe, expect, it } from 'vitest'
import { buildReport } from '../../src/app/report.ts'
import { seconds, timed } from '../../src/core/timing/timing.ts'

// SPRINT3 task 5: the run time comes from a real timer and is shown as a fact, not as time saved.
describe('measured run time', () => {
  it('measures with the clock it is given', () => {
    const ticks = [1000, 3450]
    const r = timed(
      () => 'done',
      () => ticks.shift() ?? 0,
    )
    expect(r).toEqual({ result: 'done', ms: 2450 })
    expect(seconds(r.ms)).toBe('2.5')
  })

  it('never shows 0 seconds or a negative time', () => {
    expect(seconds(0)).toBe('0.1')
    expect(seconds(-5)).toBe('0.1')
    expect(seconds(14_049)).toBe('14.0')
  })

  it('puts the measured time in the report only when it was measured', () => {
    const analysis = {
      findings: [],
      consistency: [],
      answers: {},
      questions: [],
      docNames: {},
      chunks: [],
      vendorRows: [],
    }
    const input = { mode: 'company' as const, documents: ['a.md'], date: '2026-11-28' }
    const withTime = buildReport({ ...input, analysis: { ...analysis, runMs: 1400 } })
    expect(withTime).toContain(
      'Analysed in 1.4 seconds on this device. A human review is still needed.',
    )
    expect(buildReport({ ...input, analysis })).not.toContain('Analysed in')
  })
})
