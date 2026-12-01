import { BrandMark } from '../components/BrandMark.tsx'
import { PageTag } from '../components/PageTag.tsx'
import { StatusChip } from '../components/StatusChip.tsx'
import { t } from '../i18n/t.ts'

// The 1200 x 630 social card (scripts/og.tsx renders it with the built CSS): the serif headline with
// the marker on "proof.", and the quote card with its page tag. Same brand as the site.
export function OgCard() {
  return (
    <div className="relative isolate flex h-[630px] w-[1200px] items-center gap-12 overflow-hidden bg-[var(--bg)] px-16">
      <div className="flex w-[560px] flex-col gap-6">
        <span className="flex items-center gap-3 text-[26px] font-semibold tracking-tight">
          <BrandMark size={40} />
          {t('app.name')}
        </span>
        <h1 className="display !text-[68px]">
          {t('hero.headlineLead')} <mark className="hl">{t('hero.headlineMark')}</mark>
        </h1>
        <p className="page-tag !text-[20px]">{t('hero.kicker')}</p>
      </div>
      <figure className="evidence-card flex w-[520px] flex-col gap-4 text-[20px]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-medium">{t('bento.evidence.question')}</span>
          <StatusChip status="FOUND" />
        </div>
        <blockquote className="quote leading-relaxed">
          “<span className="quote-hl">{t('bento.evidence.quote')}</span>”
        </blockquote>
        <figcaption>
          <PageTag doc={t('bento.evidence.doc')} page={1} />
        </figcaption>
      </figure>
    </div>
  )
}
