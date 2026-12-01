// Where each AI Act date sits relative to today, for the landing "Why now" timeline.
// Pure: the caller passes today's date as YYYY-MM-DD; dates are compared as ISO strings.

export type TimelineState = 'past' | 'next' | 'later'

export interface TimelineItem {
  id: string
  date: string
  state: TimelineState
}

/** Sorted by date. Dates on or before today are 'past'; the first date after today is 'next'. */
export function timelineStates(
  items: readonly { id: string; date: string }[],
  today: string,
): TimelineItem[] {
  const sorted = [...items].sort((a, b) => a.date.localeCompare(b.date))
  let nextTaken = false
  return sorted.map(({ id, date }) => {
    if (date <= today) return { id, date, state: 'past' }
    if (!nextTaken) {
      nextTaken = true
      return { id, date, state: 'next' }
    }
    return { id, date, state: 'later' }
  })
}

/** Whole days from today to date (both YYYY-MM-DD, UTC); negative when date is past. */
export function daysUntil(date: string, today: string): number {
  return Math.round(
    (Date.parse(`${date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000,
  )
}

/** The reader's own calendar date as YYYY-MM-DD. toISOString() gives the UTC date, which is a day
 *  behind for a reader in Kyiv between midnight and 02:00 (site audit 2026-11-30). */
export function localDate(now: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`
}
