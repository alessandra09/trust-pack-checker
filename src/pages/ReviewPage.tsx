import { offers, RULE_COUNTS } from '../data/load.ts'
import { EmailLine } from '../components/EmailLine.tsx'
import { priceLabel, reviewMailto, turnaroundLabel } from '../app/reviewRequest.ts'
import { t, tf, type MessageKey } from '../i18n/t.ts'
import { H2, PageTitle } from './Layout.tsx'
import { href, PAGE_PATH, SAMPLE_REPORT_FILE, SAMPLE_REPORT_PATH } from './paths.ts'

// Request-a-review page (SPRINT4 task 1). Rendered only when PAID_OFFERS_VISIBLE is true
// (src/pages/registry.tsx). One primary button on the page; every price says "from".
const STEPS = ['review.step1', 'review.step2', 'review.step3', 'review.step4'] as const
const FAQ = ['legal', 'formats', 'languages', 'unreadable'] as const

export function ReviewPage({ retentionConfirmed = offers.retentionConfirmed }) {
  return (
    <>
      <PageTitle>{t('review.title')}</PageTitle>
      <p className="text-[18px]">{t('review.intro')}</p>
      <ul className="flex list-disc flex-col gap-1 pl-5">
        <li>{tf('review.get1', RULE_COUNTS)}</li>
        <li>{t('review.get2')}</li>
        <li>{t('review.get3')}</li>
      </ul>
      <p className="font-medium">{t('review.disclaimer')}</p>
      <p className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <a href={reviewMailto()} className="btn-primary btn-hero">
          {t('review.cta')}
        </a>
        <a href={href(SAMPLE_REPORT_PATH)} className="btn-link">
          {t('review.sample')}
        </a>
      </p>
      <EmailLine />

      <H2>{t('review.offersTitle')}</H2>
      <ul className="grid gap-4 sm:grid-cols-3">
        {offers.offers.map((o) => (
          <li key={o.id} className="tile glass gap-2">
            <h3 className="text-[18px] font-semibold tracking-tight">
              {t(`review.offer.${o.id}.title` as MessageKey)}
            </h3>
            <p className="text-[20px] font-semibold">{priceLabel(o)}</p>
            <p className="text-[14px] text-[var(--muted)]">{turnaroundLabel(o)}</p>
            <p className="text-[15px]">{t(`review.offer.${o.id}.for` as MessageKey)}</p>
          </li>
        ))}
      </ul>
      <p className="text-[14px] text-[var(--muted)]">{t('review.priceNote')}</p>

      <H2>{t('review.howTitle')}</H2>
      <ol className="flex list-decimal flex-col gap-2 pl-5">
        {STEPS.map((k) => (
          <li key={k}>{t(k)}</li>
        ))}
      </ol>

      <H2>{t('review.privateTitle')}</H2>
      <p>{t('review.privateTool')}</p>
      {retentionConfirmed ? <p>{t('review.privateRetention')}</p> : null}

      <H2>{t('review.faqTitle')}</H2>
      <dl className="flex flex-col gap-3">
        {FAQ.map((k) => (
          <div key={k}>
            <dt className="font-semibold">{t(`review.faq.${k}.q` as MessageKey)}</dt>
            <dd>{t(`review.faq.${k}.a` as MessageKey)}</dd>
          </div>
        ))}
      </dl>
      <p>
        <a href={reviewMailto()} className="btn-link">
          {t('review.ctaAgain')}
        </a>{' '}
        <span className="text-[14px] text-[var(--muted)]">·</span>{' '}
        <a href={href(SAMPLE_REPORT_FILE)} download className="btn-link">
          {t('review.sampleDownload')}
        </a>
      </p>
      <p>
        {t('review.euLead')}{' '}
        <a href={href(PAGE_PATH.euDeals)} className="btn-link">
          {t('review.euLink')}
        </a>
      </p>
      <p className="font-medium">{t('review.disclaimer')}</p>
    </>
  )
}
