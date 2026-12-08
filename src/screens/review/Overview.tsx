import type { Status } from '../../core/types.ts'
import { t } from '../../i18n/t.ts'
import { ScoreRing } from '../../components/ScoreRing.tsx'
import { answerCounts, statusCounts, type Item } from './items.ts'

export const STATUSES: Status[] = ['FOUND', 'PARTIAL', 'NOT_FOUND', 'CONFLICT', 'NEEDS_HUMAN']
// Decorative segment colours; the labelled filter chips below carry the meaning (SPEC 11.4).
const SEGMENT: Record<string, string> = {
  FOUND: '#22c55e',
  PARTIAL: '#f59e0b',
  NOT_FOUND: '#71717a',
  CONFLICT: '#ef4444',
  NEEDS_HUMAN: '#8b5cf6',
  supported: '#22c55e',
  missing: '#71717a',
  owner: '#8b5cf6',
}
/** "Best passage found" is a keyword match: blue like search hits, not the amber of a partial match. */
const BEST_SEGMENT = '#6b8fd6'

type Seg = { key: string; label: string; count: number; colour: string }

/** Rings and the status bar above the list. Questions show answer statuses (brief 2026-12-08). */
export function Overview({ all, answers }: { all: Item[]; answers: boolean }) {
  const reviewed = all.filter((i) => i.reviewed !== 'pending').length
  let segs: Seg[]
  let found: number
  if (answers) {
    const c = answerCounts(all)
    found = c.supported
    segs = (['supported', 'missing', 'owner'] as const).map((k) => ({
      key: k,
      label: t(`answer.${k}`),
      count: c[k],
      colour: SEGMENT[k] ?? '',
    }))
  } else {
    const c = statusCounts(all)
    const partial = all.filter((i) => i.status === 'PARTIAL')
    const allBest = partial.length > 0 && partial.every((i) => i.best)
    found = c.FOUND + c.PARTIAL + c.CONFLICT
    segs = STATUSES.map((s) => ({
      key: s,
      label: s === 'PARTIAL' && allBest ? t('status.BEST_PASSAGE') : t(`status.${s}`),
      count: c[s],
      colour: s === 'PARTIAL' && allBest ? BEST_SEGMENT : (SEGMENT[s] ?? ''),
    }))
  }
  const title = answers ? t('overview.answers') : t('overview.distribution')
  return (
    <section
      className="enter grid gap-4 border-b border-[var(--border)] px-6 py-4 md:grid-cols-[auto_auto_1fr]"
      aria-label={title}
    >
      <div className="glass stat">
        <ScoreRing value={reviewed} total={all.length} label={t('overview.reviewed')} />
      </div>
      <div className="glass stat">
        <ScoreRing
          value={found}
          total={all.length}
          label={answers ? t('overview.supported') : t('overview.found')}
          hint={answers ? t('overview.supportedHint') : t('overview.foundHint')}
        />
      </div>
      <div className="glass stat flex flex-col justify-center gap-3">
        <span className="text-[14px] text-[var(--muted)]">{title}</span>
        <div className="dist" aria-hidden="true">
          {segs.map((s) =>
            s.count > 0 ? (
              <span
                key={s.key}
                style={{
                  width: `${(100 * s.count) / Math.max(all.length, 1)}%`,
                  background: s.colour,
                }}
              />
            ) : null,
          )}
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-[var(--muted)]">
          {segs.map((s) => (
            <span key={s.key} className="inline-flex items-center gap-1.5">
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ background: s.colour }}
                aria-hidden="true"
              />
              {s.label} <span className="tabular-nums">{s.count}</span>
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}
