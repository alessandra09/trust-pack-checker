import type { RefObject } from 'react'
import { t } from '../../i18n/t.ts'
import { AnswerChip, ANSWER_STATUSES } from '../../components/AnswerChip.tsx'
import { StatusChip } from '../../components/StatusChip.tsx'
import type { Action } from '../../app/store.ts'
import { answerCounts, statusCounts, type Item } from './items.ts'
import { STATUSES } from './Overview.tsx'

/** Status filters and search above the list. Questions filter by answer status (brief 2026-12-08). */
export function FilterBar({
  all,
  answers,
  filter,
  search,
  searchRef,
  dispatch,
}: {
  all: Item[]
  answers: boolean
  filter: string
  search: string
  searchRef: RefObject<HTMLInputElement | null>
  dispatch: (a: Action) => void
}) {
  const counts = statusCounts(all)
  const aCounts = answerCounts(all)
  const partial = all.filter((i) => i.status === 'PARTIAL')
  const allBest = partial.length > 0 && partial.every((i) => i.best)
  const chip = (key: string, body: React.ReactNode) => (
    <button
      key={key}
      type="button"
      className="chip-filter"
      aria-pressed={filter === key}
      onClick={() => dispatch({ type: 'filter', status: key })}
    >
      {body}
    </button>
  )
  return (
    <div className="sticky top-0 flex flex-wrap items-center gap-2 border-b border-[var(--border)] bg-[var(--bg)] px-6 py-3">
      {chip('all', `${t('review.filter.all')} · ${all.length}`)}
      {answers
        ? ANSWER_STATUSES.map((s) => chip(s, <AnswerChip status={s} count={aCounts[s]} />))
        : STATUSES.map((s) =>
            chip(s, <StatusChip status={s} count={counts[s]} best={s === 'PARTIAL' && allBest} />),
          )}
      <input
        ref={searchRef}
        type="search"
        className="input ml-auto w-56"
        placeholder={t('review.filter.search')}
        aria-label={t('review.filter.search')}
        value={search}
        onChange={(e) => dispatch({ type: 'filter', search: e.target.value })}
      />
    </div>
  )
}
