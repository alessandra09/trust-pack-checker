import { art28, redFlags } from '../data/load.ts'
import { t, tf } from '../i18n/t.ts'

// "5 red flags in a DPA" (owner's approval 2026-12-01): clauses that look normal but leave the
// customer exposed. The flag wording lives in src/data/redflags.json; "What the GDPR says" is the
// linked check's own requirement text from art28.rules.json, so the law is worded in one place only.
const fmt = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

export function RedFlags() {
  return (
    <section aria-labelledby="flags-title" className="flex flex-col gap-8">
      <div className="flex max-w-[640px] flex-col gap-3">
        <span className="kicker">{t('redFlags.kicker')}</span>
        <h2 id="flags-title" className="h2">
          {t('redFlags.title')}
        </h2>
        <p className="text-[var(--muted)]">{t('redFlags.body')}</p>
      </div>
      <ol className="flags">
        {redFlags.flags.map((f, i) => {
          const rule = art28.rules.find((r) => r.id === f.ruleId)
          return (
            <li key={f.id} className="flag-card">
              <div className="flag-head">
                <span className="flag-num" aria-hidden="true">
                  {String(i + 1).padStart(2, '0')}
                </span>
                {rule ? (
                  <span className="flag-article">{rule.article.replace(/ context$/, '')}</span>
                ) : null}
              </div>
              <h3 className="text-[17px] leading-snug font-semibold">{f.flag}</h3>
              <p className="text-[15px] text-[var(--muted)]">{f.lookFor}</p>
              {rule ? (
                <details className="flag-law">
                  <summary>{t('redFlags.lawSays')}</summary>
                  <p>{rule.requirement}</p>
                </details>
              ) : null}
            </li>
          )
        })}
      </ol>
      <p className="max-w-[720px] text-[13px] text-[var(--muted)]">
        {tf('redFlags.note', {
          date: fmt.format(new Date(`${redFlags.lastVerified}T00:00:00Z`)),
        })}{' '}
        <a
          href={redFlags.source}
          target="_blank"
          rel="noreferrer noopener"
          className="underline underline-offset-2"
        >
          {t('redFlags.source')}
        </a>
      </p>
    </section>
  )
}
