import { AUTHOR } from '../app/config.ts'
import { onWeb } from '../data/load.ts'
import { t } from '../i18n/t.ts'
import { BASE } from '../pages/paths.ts'

// Trust blocks (SPRINT3 task 4, from NN/g "trustworthy design"): upfront costs, the person behind
// the tool, and real outside voices. No stock photos and no placeholder quotes.

declare const __OWNER_PHOTO__: boolean | undefined
/** True only when public/owner.jpg existed at build time (set in vite.config.ts). */
const hasPhoto = typeof __OWNER_PHOTO__ !== 'undefined' && __OWNER_PHOTO__

export function CostsBlock() {
  return (
    <section aria-labelledby="costs-title" className="flex max-w-[640px] flex-col gap-3">
      <span className="kicker">{t('costs.kicker')}</span>
      <h2 id="costs-title" className="h2">
        {t('costs.title')}
      </h2>
      <ul className="flex list-disc flex-col gap-1 pl-5">
        <li>{t('costs.tool')}</li>
        <li>{t('costs.pilot')}</li>
        <li>
          {t('costs.paid')}{' '}
          {AUTHOR.email ? (
            <a className="underline underline-offset-4" href={`mailto:${AUTHOR.email}`}>
              {AUTHOR.email}
            </a>
          ) : null}
        </li>
      </ul>
    </section>
  )
}

export function OwnerBlock() {
  return (
    <section aria-labelledby="owner-title" className="flex flex-col gap-4">
      <h2 id="owner-title" className="h2">
        {t('owner.title')}
      </h2>
      <div className="flex max-w-[640px] items-start gap-5">
        {hasPhoto ? (
          <img
            src={`${BASE}owner.jpg`}
            alt={AUTHOR.name}
            width={96}
            height={96}
            className="h-24 w-24 flex-none rounded-full object-cover"
          />
        ) : null}
        <div className="flex flex-col gap-1">
          <p className="text-[18px] font-semibold">{AUTHOR.name}</p>
          <p className="text-[var(--muted)]">{t('owner.role')}</p>
          <p>{t('owner.body')}</p>
          {AUTHOR.linkedin ? (
            <a
              className="btn-link self-start"
              href={AUTHOR.linkedin}
              target="_blank"
              rel="noreferrer noopener"
            >
              {t('owner.linkedin')}
            </a>
          ) : null}
          {AUTHOR.contact ? (
            <a
              className="btn-link self-start"
              href={AUTHOR.contact}
              {...(AUTHOR.contact.startsWith('http')
                ? { target: '_blank', rel: 'noreferrer noopener' }
                : {})}
            >
              {t('about.feedback')}
            </a>
          ) : null}
        </div>
      </div>
    </section>
  )
}

/** Hidden until at least one real quote with written permission is in src/data/onweb.json. */
export function OnWebBlock() {
  if (onWeb.quotes.length === 0) return null
  return (
    <section aria-labelledby="onweb-title" className="flex flex-col gap-4">
      <h2 id="onweb-title" className="h2">
        {t('onweb.title')}
      </h2>
      {onWeb.quotes.map((q) => (
        <figure key={q.quote} className="evidence-card max-w-[640px]">
          <blockquote className="quote">“{q.quote}”</blockquote>
          <figcaption className="mt-2 text-[14px] text-[var(--muted)]">
            {q.link ? <a href={q.link}>{q.name}</a> : q.name}, {q.role}
          </figcaption>
        </figure>
      ))}
    </section>
  )
}
