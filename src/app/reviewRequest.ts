import { offers } from '../data/load.ts'
import { t, tf, type MessageKey } from '../i18n/t.ts'
import { AUTHOR } from './config.ts'

// Paid review request (SPRINT4 task 1): a mailto: link, no form service and no storage.
// The body asks for the four things needed for a quote: company, document type, count, deadline.
export function reviewMailto(email: string = AUTHOR.email): string {
  const q = (s: string) => encodeURIComponent(s)
  return `mailto:${email}?subject=${q(t('review.mail.subject'))}&body=${q(t('review.mail.body'))}`
}

/** Procurement Readiness Pack pilot request (SPRINT4 task 8). */
export function euDealsMailto(email: string = AUTHOR.email): string {
  const q = (s: string) => encodeURIComponent(s)
  return `mailto:${email}?subject=${q(t('eu.mail.subject'))}&body=${q(t('eu.mail.body'))}`
}

export type Offer = (typeof offers.offers)[number]

/** "from EUR 149 per document": a price is never shown without "from" (SPRINT4 section 1). */
export function priceLabel(o: Offer): string {
  const key: MessageKey = o.unit === 'batch' ? 'review.price.batch' : 'review.price.document'
  return tf(key, {
    currency: offers.currency,
    price: String(o.fromPrice),
    documents: String(o.documents),
  })
}

/** Turnaround from the data file; offers without a fixed time say it is agreed before the start. */
export function turnaroundLabel(o: Offer): string {
  return o.turnaroundHours === null
    ? t('review.turnaround.agreed')
    : tf('review.turnaround.hours', { hours: String(o.turnaroundHours) })
}
