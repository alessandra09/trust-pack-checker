import type { Overclaim } from '../../core/qa/overclaim.ts'
import { t } from '../../i18n/t.ts'

// Feature B (brief 2026-12-08): risky words in the draft, each with a reason and safer wording.
export function OverclaimList({ claims }: { claims: Overclaim[] }) {
  if (claims.length === 0) return null
  return (
    <section
      aria-label={t('overclaim.title')}
      aria-live="polite"
      className="flex flex-col gap-2 rounded-[10px] border border-[var(--partial-fg)] p-3 text-[14px]"
    >
      <p className="font-semibold text-[var(--partial-fg)]">
        <span aria-hidden="true">⚠ </span>
        {t('overclaim.title')}
      </p>
      <p>{t('overclaim.intro')}</p>
      <ul className="flex flex-col gap-2">
        {claims.map((c) => (
          <li key={`${c.start}-${c.id}`}>
            <mark className="rounded px-1">{c.text}</mark>: {c.reason}
            <br />
            <span className="text-[var(--muted)]">{t('overclaim.safer')}</span> {c.safer}
          </li>
        ))}
      </ul>
    </section>
  )
}
