import { AUTHOR } from '../app/config.ts'
import { PAID_OFFERS_VISIBLE } from '../app/flags.ts'
import { offers, onWeb } from '../data/load.ts'
import { href, PAGE_PATH } from '../pages/paths.ts'
import { t, tf } from '../i18n/t.ts'
import { OWNER_PHOTO } from '../app/ownerPhoto.ts'

// Trust blocks (SPRINT3 task 4, from NN/g "trustworthy design"): upfront costs, the person behind
// the tool, and real outside voices. No stock photos and no placeholder quotes.

// Owner's portrait (sent by her 2026-12-01): cropped and resized only, metadata stripped, face and
// colours untouched. A small rounded square with a hairline border (owner's spec 2026-12-01); left out
// entirely when the source is missing or under 400 px (src/core/owner/photo.ts).

export function CostsBlock({ paid = PAID_OFFERS_VISIBLE }: { paid?: boolean }) {
  if (paid) return <PaidCosts />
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

// SPRINT4 task 6 (flag on): tool free, pilot free for feedback and permission to quote, paid from
// the lowest "from" price per document in src/data/offers.json.
function PaidCosts() {
  const from = Math.min(
    ...offers.offers.filter((o) => o.unit === 'document').map((o) => o.fromPrice),
  )
  return (
    <section aria-labelledby="costs-title" className="flex max-w-[640px] flex-col gap-3">
      <span className="kicker">{t('costs.kicker')}</span>
      <h2 id="costs-title" className="h2">
        {t('costs.title')}
      </h2>
      <ul className="flex list-disc flex-col gap-1 pl-5">
        <li>{t('costs.tool')}</li>
        <li>{t('costs.pilotPaid')}</li>
        <li>
          {tf('costs.paidFrom', { currency: offers.currency, price: String(from) })}{' '}
          <a className="underline underline-offset-4" href={href(PAGE_PATH.review)}>
            {t('costs.paidLink')}
          </a>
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
      <div className="owner-card">
        {OWNER_PHOTO ? (
          <figure className="owner-photo">
            <img
              src={OWNER_PHOTO.large}
              srcSet={`${OWNER_PHOTO.small} 192w, ${OWNER_PHOTO.large} 240w`}
              sizes="(min-width: 640px) 120px, 96px"
              alt={tf('owner.photoAlt', { name: AUTHOR.name })}
              width={120}
              height={120}
              loading="lazy"
              decoding="async"
            />
          </figure>
        ) : null}
        <div className="flex flex-col gap-2">
          <p className="text-[22px] font-semibold">{AUTHOR.name}</p>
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
