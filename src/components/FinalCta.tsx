import { AUTHOR } from '../app/config.ts'
import { t } from '../i18n/t.ts'
import { href, PAGE_PATH, SAMPLE_REPORT_PATH } from '../pages/paths.ts'

// Closing call to action (redesign 2026-11-30): one band at the end of the landing with the same
// two choices as the hero, so a reader who scrolled the whole page does not have to scroll back.
export function FinalCta() {
  if (!AUTHOR.email) return null
  return (
    <section className="final-cta" aria-labelledby="final-cta-title">
      <div className="page-wrap flex flex-col items-start gap-5">
        <h2 id="final-cta-title" className="display final-cta-title">
          {t('final.title')}
        </h2>
        <p className="final-cta-body">{t('final.body')}</p>
        <div className="final-ctas">
          <a
            href={AUTHOR.pilotForm || href(PAGE_PATH.pilot)}
            className="btn-hero final-cta-primary"
          >
            {t('consult.cta')}
          </a>
          <a href={href(SAMPLE_REPORT_PATH)} className="btn-hero final-cta-secondary">
            {t('pilot.sample')}
          </a>
        </div>
      </div>
    </section>
  )
}
