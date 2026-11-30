import { describe, expect, it } from 'vitest'
import { daysUntil, timelineStates } from '../../src/core/aiact/timeline.ts'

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
