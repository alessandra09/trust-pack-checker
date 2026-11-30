import { describe, expect, it } from 'vitest'
import { daysUntil, localDate, timelineStates } from '../../src/core/aiact/timeline.ts'

const items = [
  { id: 'C', date: '2027-12-02' },
  { id: 'A', date: '2025-02-02' },
  { id: 'B', date: '2026-12-02' },
]

describe('timelineStates', () => {
  it('sorts by date and marks past, next and later', () => {
    expect(timelineStates(items, '2026-11-30').map((i) => [i.id, i.state])).toEqual([
      ['A', 'past'],
      ['B', 'next'],
      ['C', 'later'],
    ])
  })
  it('treats a date equal to today as past', () => {
    expect(timelineStates(items, '2026-12-02').map((i) => i.state)).toEqual([
      'past',
      'past',
      'next',
    ])
  })
  it('has no next when every date is past', () => {
    expect(timelineStates(items, '2030-01-01').every((i) => i.state === 'past')).toBe(true)
  })
})

describe('daysUntil', () => {
  it('counts whole days', () => {
    expect(daysUntil('2026-12-02', '2026-11-30')).toBe(2)
    expect(daysUntil('2026-11-28', '2026-11-30')).toBe(-2)
  })
})

// Bug (site audit 2026-11-30): the landing used the UTC date, so a reader in Kyiv just after
// midnight on 2 Dec 2026 saw "Next: tomorrow" for a date that already applied.
describe('localDate', () => {
  it("uses the reader's own calendar day, not the UTC day", () => {
    expect(localDate(new Date(2026, 11, 2, 0, 30))).toBe('2026-12-02')
    expect(localDate(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
  })
})
