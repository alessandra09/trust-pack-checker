import type { AnswerStatus } from '../core/qa/status.ts'
import { t } from '../i18n/t.ts'

// Answer status (brief 2026-12-08). Icon and text label, never colour alone (SPEC 11.4).
const STYLE: Record<AnswerStatus, { icon: string; cls: string }> = {
  supported: { icon: '✓', cls: 'bg-[var(--found-bg)] text-[var(--found-fg)]' },
  missing: { icon: '○', cls: 'bg-[var(--notfound-bg)] text-[var(--notfound-fg)]' },
  owner: { icon: '?', cls: 'bg-[var(--human-bg)] text-[var(--human-fg)]' },
}
export const ANSWER_STATUSES: AnswerStatus[] = ['supported', 'missing', 'owner']

export function AnswerChip({ status, count }: { status: AnswerStatus; count?: number }) {
  const s = STYLE[status]
  return (
    <span
      data-answer={status}
      className={`status-chip inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[14px] font-medium whitespace-nowrap ${s.cls}`}
    >
      <span aria-hidden="true">{s.icon}</span>
      {t(`answer.${status}`)}
      {count !== undefined ? <span className="tabular-nums">· {count}</span> : null}
    </span>
  )
}
