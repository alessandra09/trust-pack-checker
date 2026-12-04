import { useRef } from 'react'
import { t, tf } from '../i18n/t.ts'
import { useHeaderCta, useReveal } from '../app/useReveal.ts'
import type { Mode } from '../app/types.ts'
import { AUTHOR } from '../app/config.ts'
import { Icon, type IconName } from '../components/Icon.tsx'
import { RULE_COUNTS, onWeb } from '../data/load.ts'
import { EvalResults } from '../components/EvalResults.tsx'
import { OWNER_PHOTO } from '../app/ownerPhoto.ts'
import { HeroEvidence } from '../components/HeroEvidence.tsx'
import { HeroLoop } from '../components/HeroLoop.tsx'
import { FinalCta } from '../components/FinalCta.tsx'
import { PilotOffer } from '../components/PilotOffer.tsx'
import { WhyNow } from '../components/WhyNow.tsx'
import { RedFlags } from '../components/RedFlags.tsx'
import { CostsBlock, OnWebBlock, OwnerBlock } from '../components/TrustBlocks.tsx'
import { href, PAGE_PATH, SAMPLE_REPORT_PATH } from '../pages/paths.ts'
import { PAID_OFFERS_VISIBLE } from '../app/flags.ts'

// Landing (DESIGN2 section 4, owner's conversion pass, redesign 2026-11-30): hero with a loop of the
// real app and two equal calls to action, proof strip, how it works, why now (AI Act dates), use
// cases, measured results, pilot and consultant cards, and a closing call to action.
const PROOF: { icon: IconName; text: () => string }[] = [
  { icon: 'lock', text: () => t('proof.local') },
  // 12 checks come from Art. 28 itself, the rest are good practice: say so rather than "20 Art. 28".
  {
    icon: 'file',
    text: () => tf('proof.rules', RULE_COUNTS),
  },
  { icon: 'check', text: () => t('proof.verbatim') },
]
const STEPS: { icon: IconName; n: 1 | 2 | 3 }[] = [
  { icon: 'upload', n: 1 },
  { icon: 'lock', n: 2 },
  { icon: 'check', n: 3 },
]

export function ModeScreen({
  onMode,
  onSample,
  onBatch,
  paid = PAID_OFFERS_VISIBLE,
}: {
  onMode: (m: Mode) => void
  onSample: (m: Mode) => void
  onBatch: () => void
  /** SPRINT4 safety switch: paid review link and prices. */
  paid?: boolean
}) {
  const root = useRef<HTMLDivElement>(null)
  const ctas = useRef<HTMLDivElement>(null)
  useReveal(root)
  useHeaderCta(ctas)
  return (
    <div ref={root} className="flex flex-col">
      <section className="page-wrap pt-12 pb-16 md:pt-24 md:pb-24" aria-labelledby="hero-title">
        <div className="hero-grid">
          <div className="flex max-w-[640px] flex-col items-start gap-6">
            <h1 id="hero-title" className="display enter">
              {t('hero.headlineLead')} <mark className="hl">{t('hero.headlineMark')}</mark>
            </h1>
            <p className="lede enter">{t('hero.subline')}</p>
            <div ref={ctas} className="enter-2 hero-ctas">
              <a href={href(SAMPLE_REPORT_PATH)} className="btn-secondary btn-hero">
                {t('pilot.sample')}
              </a>
              <a href={AUTHOR.pilotForm || href(PAGE_PATH.pilot)} className="btn-primary btn-hero">
                {t('consult.cta')}
              </a>
            </div>
            <p className="enter-2 text-[14px] text-[var(--muted)]">
              <button type="button" className="btn-link" onClick={() => onSample('company')}>
                {t('mode.sample')}
              </button>
              {' · '}
              {t('mode.sampleNote')}
            </p>
            {paid ? (
              <p className="enter-2 text-[14px]">
                <a href={href(PAGE_PATH.review)} className="btn-link">
                  {t('nav.paid')}
                </a>
              </p>
            ) : null}
            <p className="enter-2 hero-byline max-w-[560px] text-[15px] text-[var(--muted)]">
              {OWNER_PHOTO ? (
                <img
                  src={OWNER_PHOTO.avatar}
                  alt=""
                  width={48}
                  height={48}
                  className="hero-avatar"
                />
              ) : null}
              <span>
                <Byline />
              </span>
            </p>
          </div>
          <div className="hero-visual">
            <HeroEvidence />
            <HeroLoop />
          </div>
        </div>
      </section>

      <section className="reveal border-y border-[var(--border)] bg-[var(--surface)] py-8">
        <ul className="page-wrap proof-strip">
          {PROOF.map((p) => (
            <li key={p.icon} className="proof">
              <span className="card-icon !mb-0">
                <Icon name={p.icon} />
              </span>
              {p.text()}
            </li>
          ))}
        </ul>
      </section>

      <section className="reveal page-wrap py-[var(--section)]" aria-labelledby="steps-title">
        <h2 id="steps-title" className="h2 mb-10">
          {t('steps.title')}
        </h2>
        <ol className="steps">
          {STEPS.map((s) => (
            <li key={s.n} className="flex flex-col gap-2">
              <div className="step-head">
                <span className="step-num" aria-hidden="true">
                  {s.n}
                </span>
                <span className="card-icon !mb-0">
                  <Icon name={s.icon} />
                </span>
              </div>
              <h3 className="text-[18px] font-semibold">{t(`steps.${s.n}.title`)}</h3>
              <p className="max-w-[34ch] text-[var(--muted)]">{t(`steps.${s.n}.body`)}</p>
            </li>
          ))}
        </ol>
      </section>

      <div className="reveal section page-wrap">
        <RedFlags />
      </div>

      <div className="reveal section page-wrap">
        <WhyNow />
      </div>

      <section className="reveal section page-wrap" aria-labelledby="mode-title">
        <h2 id="mode-title" className="h2 mb-8">
          {t('mode.title')}
        </h2>
        <div className="bento bento-3">
          {(['company', 'client', 'batch'] as const).map((m) => (
            <div key={m} className="tile glass gap-3">
              <span className="card-icon">
                <Icon name={m === 'company' ? 'answer' : m === 'client' ? 'review' : 'file'} />
              </span>
              <h3 className="text-[20px] font-semibold tracking-tight">{t(`mode.${m}.title`)}</h3>
              <p className="text-[var(--muted)]">{t(`mode.${m}.body`)}</p>
              <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-2 pt-3">
                <button
                  type="button"
                  className="btn-secondary"
                  aria-label={`${t('mode.start')}: ${t(`mode.${m}.title`)}`}
                  onClick={() => (m === 'batch' ? onBatch() : onMode(m))}
                >
                  {t('mode.start')} <span aria-hidden="true">→</span>
                </button>
                {m === 'client' ? (
                  <button type="button" className="btn-link" onClick={() => onSample('client')}>
                    {t('mode.client.sample')}
                  </button>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Desktop: results and costs side by side, so the lower half is not a column of text on the
          left with empty space on the right (audit 2026-12-01). The person comes before the ask. */}
      <div className="reveal section page-wrap duo">
        <EvalResults />
        <CostsBlock paid={paid} />
      </div>
      <div className="reveal section page-wrap">
        <OwnerBlock />
      </div>
      <div className="reveal section page-wrap">
        <PilotOffer />
      </div>
      {onWeb.quotes.length ? (
        <div className="reveal section page-wrap">
          <OnWebBlock />
        </div>
      ) : null}
      <FinalCta />
    </div>
  )
}

// "Built by {name}, who ...": only the name is a link (owner's iPhone review 2026-12-01), the rest
// of the sentence stays plain text in the normal colour.
function Byline() {
  const [before = '', after = ''] = t('hero.builtBy').split('{name}')
  return (
    <>
      {before}
      {AUTHOR.linkedin ? (
        <a href={AUTHOR.linkedin} target="_blank" rel="noreferrer noopener" className="byline-name">
          {AUTHOR.name}
        </a>
      ) : (
        AUTHOR.name
      )}
      {after}
    </>
  )
}
