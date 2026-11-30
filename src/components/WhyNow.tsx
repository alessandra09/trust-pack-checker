import { daysUntil, timelineStates } from '../core/aiact/timeline.ts'
import { dates } from '../data/load.ts'
import { t, tf } from '../i18n/t.ts'

// "Why now" (redesign 2026-11-30): vendor reviews already ask about AI, so the landing shows the
// AI Act dates from src/data/dates.json on a timeline. Today is the reader's own date; the next
// date is marked by code. Labels are short UI names; the legal wording stays in the data file.
const LABEL = {
  'D-LITERACY': () => t('whyNow.D-LITERACY'),
  'D-TRANSPARENCY': () => t('whyNow.D-TRANSPARENCY'),
  'D-ART50-2-EXISTING': () => t('whyNow.D-ART50-2-EXISTING'),
  'D-HIGH-RISK-ANNEX-III': () => t('whyNow.D-HIGH-RISK-ANNEX-III'),
} as const
const SHOWN: readonly string[] = Object.keys(LABEL)
const labelFor = (id: string) => Object.entries(LABEL).find(([k]) => k === id)?.[1]() ?? id

const fmt = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})
const show = (iso: string) => fmt.format(new Date(`${iso}T00:00:00Z`))
const nextLabel = (n: number) =>
  n === 1 ? t('whyNow.nextOne') : tf('whyNow.next', { n: String(n) })

export function WhyNow() {
  const today = new Date().toISOString().slice(0, 10)
  const picked = dates.dates.filter((d) => SHOWN.includes(d.id))
  const items = timelineStates(picked, today)
  const checked = picked
    .map((d) => d.lastVerified)
    .filter((d): d is string => d !== null)
    .sort()[0]
  return (
    <section aria-labelledby="whyNow-title" className="flex flex-col gap-6">
      <div className="flex max-w-[640px] flex-col gap-3">
        <span className="kicker">{t('whyNow.kicker')}</span>
        <h2 id="whyNow-title" className="h2">
          {t('whyNow.title')}
        </h2>
        <p className="text-[var(--muted)]">{t('whyNow.body')}</p>
      </div>
      <ol className="timeline">
        {items.map((i) => {
          const d = picked.find((p) => p.id === i.id)
          return (
            <li key={i.id} className={`timeline-item is-${i.state}`}>
              <span className="timeline-dot" aria-hidden="true" />
              <time dateTime={i.date} className="timeline-date">
                {show(i.date)}
              </time>
              <span className="timeline-label">{labelFor(i.id)}</span>
              <span className="timeline-state">
                {i.state === 'past'
                  ? t('whyNow.applies')
                  : i.state === 'next'
                    ? nextLabel(daysUntil(i.date, today))
                    : t('whyNow.later')}
                {d ? (
                  <>
                    {' · '}
                    <a
                      href={d.source}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="underline underline-offset-2"
                    >
                      {t('whyNow.source')}
                    </a>
                  </>
                ) : null}
              </span>
            </li>
          )
        })}
      </ol>
      <p className="max-w-[720px] text-[13px] text-[var(--muted)]">
        {tf('whyNow.note', { date: checked ? show(checked) : '' })}
      </p>
    </section>
  )
}
