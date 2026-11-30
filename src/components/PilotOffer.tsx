import { AUTHOR } from '../app/config.ts'
import { t } from '../i18n/t.ts'
import { href, PAGE_PATH, SAMPLE_REPORT_PATH } from '../pages/paths.ts'
import { EmailLine } from './EmailLine.tsx'

// Free pilot (owner's conversion pass): two cards, companies and DPO consultants, each with one
// primary button to the pilot request form. Shared terms and the sample report sit below them.
export function PilotOffer() {
  if (!AUTHOR.email) return null
  const form = AUTHOR.pilotForm || href(PAGE_PATH.pilot)
  return (
    <section id="pilot" className="flex flex-col gap-6" aria-labelledby="pilot-title">
      <div className="flex flex-col gap-1">
        <span className="kicker">{t('pilot.kicker')}</span>
        <h2 id="pilot-title" className="h2">
          {t('pilot.heading')}
        </h2>
      </div>
      <div className="bento">
        <div className="tile glass gap-3">
          <h3 className="text-[20px] font-semibold tracking-tight">{t('pilot.title')}</h3>
          <p>{t('pilot.body')}</p>
          <div className="mt-auto pt-3">
            <a href={form} className="btn-primary btn-hero">
              {t('pilot.formCta')}
            </a>
          </div>
        </div>
        <div className="tile glass gap-3">
          <h3 className="text-[20px] font-semibold tracking-tight">{t('consult.title')}</h3>
          <p>{t('consult.body')}</p>
          <div className="mt-auto pt-3">
            <a href={form} className="btn-primary btn-hero">
              {t('consult.formCta')}
            </a>
          </div>
        </div>
      </div>
      <div className="flex max-w-[720px] flex-col gap-1 text-[14px]">
        <p>{t('pilot.privacy')}</p>
        <p className="text-[var(--muted)]">
          {t('pilot.note')} {t('pilot.response')}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
        <a href={href(SAMPLE_REPORT_PATH)} className="btn-link">
          {t('pilot.sample')}
        </a>
        <span className="text-[13px] text-[var(--muted)]">{t('pilot.sampleNote')}</span>
        {AUTHOR.pilot ? (
          <a href={AUTHOR.pilot} className="btn-link">
            {t('pilot.cta')}
          </a>
        ) : null}
      </div>
      <EmailLine />
    </section>
  )
}
