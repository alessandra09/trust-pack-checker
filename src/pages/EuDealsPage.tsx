import { euDeals, sampleEuPack } from '../data/load.ts'
import type { PackIntake } from '../data/schemas.ts'
import { buildPack, type PackCell } from '../core/pack/pack.ts'
import { EmailLine } from '../components/EmailLine.tsx'
import { euDealsMailto } from '../app/reviewRequest.ts'
import { t, tf, type MessageKey } from '../i18n/t.ts'
import { H2, PageTitle } from './Layout.tsx'
import { href, PAGE_PATH, SAMPLE_REPORT_PATH } from './paths.ts'

// Procurement Readiness Pack (SPRINT4 task 8), for non-EU SaaS and IT outsourcing teams. Built only
// when PAID_OFFERS_VISIBLE is true (src/pages/registry.tsx). One primary button; prices say "from".
const PARTS = ['eu.part1', 'eu.part2', 'eu.part3', 'eu.part4'] as const
const NOT = ['eu.not1', 'eu.not2', 'eu.not3'] as const
const STEPS = ['eu.step1', 'eu.step2', 'eu.step3', 'eu.step4'] as const
const NEED = ['eu.need1', 'eu.need2', 'eu.need3', 'eu.need4'] as const

export const euPrice = () =>
  tf('eu.price', {
    currency: euDeals.price.currency,
    pilot: String(euDeals.price.pilotFrom),
    from: String(euDeals.price.from),
  })

const List = ({ keys, ordered }: { keys: readonly MessageKey[]; ordered?: boolean }) => {
  const Tag = ordered ? 'ol' : 'ul'
  return (
    <Tag className={`flex flex-col gap-1 pl-5 ${ordered ? 'list-decimal' : 'list-disc'}`}>
      {keys.map((k) => (
        <li key={k}>{t(k)}</li>
      ))}
    </Tag>
  )
}

export function EuDealsPage() {
  return (
    <>
      <PageTitle>{t('eu.title')}</PageTitle>
      <p className="text-[20px] font-medium">{t('eu.problem')}</p>
      <p>{t('eu.audience')}</p>
      <p className="font-medium">{t('review.disclaimer')}</p>
      <div className="tile glass gap-2">
        <p className="text-[20px] font-semibold">{euPrice()}</p>
        <p className="text-[14px] text-[var(--muted)]">
          {tf('eu.turnaround', {
            min: String(euDeals.turnaroundWorkingDays.min),
            max: String(euDeals.turnaroundWorkingDays.max),
          })}
        </p>
        <p>{t('eu.scope')}</p>
        <List keys={PARTS} ordered />
      </div>
      <p className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <a href={euDealsMailto()} className="btn-primary btn-hero">
          {t('eu.cta')}
        </a>
        <a href={href(PAGE_PATH.euPack)} className="btn-link">
          {t('eu.sample')}
        </a>
        <span className="text-[14px] text-[var(--muted)]">{t('eu.sampleNote')}</span>
      </p>
      <EmailLine />
      <H2>{t('eu.notTitle')}</H2>
      <List keys={NOT} />
      <H2>{t('eu.howTitle')}</H2>
      <List keys={STEPS} ordered />
      <H2>{t('eu.needTitle')}</H2>
      <List keys={NEED} />
      <p className="font-medium">{t('review.disclaimer')}</p>
    </>
  )
}

function Cell({ c }: { c: PackCell }) {
  if (c.gap) return <strong className="text-[var(--muted)]">{c.text}</strong>
  return (
    <>
      {c.text}
      {c.source ? (
        <span className="block text-[13px] text-[var(--muted)]">
          {tf('eu.pack.source', { source: c.source })}
        </span>
      ) : null}
    </>
  )
}

const th = 'border-b border-[var(--border)] py-2 pr-3 text-left align-top text-[13px]'
const td = 'border-b border-[var(--border)] py-2 pr-3 align-top text-[15px]'

/** The sample pack: exactly what buildPack makes from the fictional intake. */
export function EuPackPage({ intake = sampleEuPack }: { intake?: PackIntake }) {
  const pack = buildPack(intake, euDeals)
  const cols = euDeals.registerColumns.filter((c) => c !== 'name')
  return (
    <>
      <p className="kicker">{t('eu.pack.label')}</p>
      <PageTitle>{t('eu.pack.title')}</PageTitle>
      <p>{t('eu.pack.intro')}</p>
      <p className="text-[15px]">
        {tf('eu.pack.company', { company: pack.company })} ·{' '}
        {tf('eu.pack.gaps', { n: String(pack.gaps) })}
      </p>
      <p className="font-medium">{t('review.disclaimer')}</p>

      <H2>{t('eu.pack.part1Title')}</H2>
      <p>
        {t('eu.pack.part1')}{' '}
        <a href={href(SAMPLE_REPORT_PATH)} className="btn-link">
          {t('eu.pack.part1Link')}
        </a>
      </p>

      <H2>{t('eu.pack.part2Title')}</H2>
      <p className="text-[14px] text-[var(--muted)]">
        {tf('eu.pack.part2Note', { article: euDeals.ropa.article })}
      </p>
      <table className="w-full table-fixed [overflow-wrap:anywhere]">
        <thead>
          <tr>
            <th className={th}>{t('eu.pack.col.field')}</th>
            <th className={th}>{t('eu.pack.col.value')}</th>
          </tr>
        </thead>
        <tbody>
          {pack.ropa.map((r) => (
            <tr key={r.label}>
              <td className={td}>{r.label}</td>
              <td className={td}>
                <Cell c={r.value} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <H2>{t('eu.pack.part3Title')}</H2>
      <div className="flex flex-col gap-3">
        {pack.register.map((r) => (
          <dl key={r.name} className="tile glass gap-1">
            <dt className="font-semibold">{r.name}</dt>
            {cols.map((c) => (
              <dd key={c} className="text-[15px]">
                <span className="text-[var(--muted)]">{t(`eu.pack.col.${c}` as MessageKey)}:</span>{' '}
                {r.cells[c] ? <Cell c={r.cells[c]} /> : null}
              </dd>
            ))}
          </dl>
        ))}
      </div>

      <H2>{t('eu.pack.part4Title')}</H2>
      <table className="w-full table-fixed [overflow-wrap:anywhere]">
        <thead>
          <tr>
            <th className={th}>{t('eu.pack.col.question')}</th>
            <th className={th}>{t('eu.pack.col.answer')}</th>
          </tr>
        </thead>
        <tbody>
          {pack.answers.map((a) => (
            <tr key={a.id}>
              <td className={td}>{a.question}</td>
              <td className={td}>
                <Cell c={a.answer} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="kicker">{t('eu.pack.label')}</p>
    </>
  )
}
