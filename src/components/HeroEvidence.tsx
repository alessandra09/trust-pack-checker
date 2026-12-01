import { t } from '../i18n/t.ts'
import { PageTag } from './PageTag.tsx'
import { StatusChip } from './StatusChip.tsx'

// Hero evidence card (site audit 2026-11-30): the one thing this tool does that others do not, shown
// as a readable object instead of a small screen recording. The quote is from the synthetic sample DPA
// and tests/unit/landing.test.ts checks it with verifyQuote, so "Found in text" here is true.
export function HeroEvidence() {
  return (
    <aside className="hero-evidence" data-sweep aria-label={t('bento.evidence.example')}>
      <p className="hero-evidence-kicker">{t('bento.evidence.example')}</p>
      <p className="hero-evidence-q">{t('bento.evidence.question')}</p>
      <blockquote className="hero-evidence-quote">
        “<span className="quote-hl">{t('bento.evidence.quote')}</span>”
      </blockquote>
      <div className="hero-evidence-foot">
        <PageTag doc={t('bento.evidence.doc')} page={1} />
        <StatusChip status="FOUND" />
      </div>
      <p className="hero-evidence-check">
        <span aria-hidden="true">✓</span> {t('heroEvidence.check')}
      </p>
    </aside>
  )
}
