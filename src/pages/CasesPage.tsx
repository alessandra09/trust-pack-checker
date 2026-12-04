import type { Case } from '../data/schemas.ts'
import { t, tf, type MessageKey } from '../i18n/t.ts'
import { H2, PageTitle } from './Layout.tsx'

// Case studies (SPRINT4 task 3), generated from src/data/cases.json. Only approved cases reach this
// page (src/pages/registry.tsx); permissionRef is never rendered. No placeholders.
export function CasesPage({ cases }: { cases: Case[] }) {
  return (
    <>
      <PageTitle>{t('cases.title')}</PageTitle>
      <p>{t('cases.intro')}</p>
      {cases.map((c) => (
        <section key={c.id} aria-labelledby={`${c.id}-title`} className="flex flex-col gap-2">
          <H2>
            <span id={`${c.id}-title`}>{c.clientType}</span>
          </H2>
          <ul className="flex list-disc flex-col gap-1 pl-5 text-[15px]">
            <li>{tf('cases.documents', { n: String(c.documents) })}</li>
            <li>{tf('cases.toolTime', { s: String(c.toolRunSeconds) })}</li>
            <li>{tf('cases.ownerTime', { min: String(c.ownerReviewMinutes) })}</li>
            <li>{tf('cases.date', { date: c.date })}</li>
          </ul>
          {c.findings.map((f) => (
            <figure key={f.quote} className="evidence-card">
              <figcaption className="font-semibold">
                {f.check} · {t(`status.${f.status}` as MessageKey)}
              </figcaption>
              <blockquote className="quote">“{f.quote}”</blockquote>
              <p className="text-[13px] text-[var(--muted)]">
                {tf('tag.page', { page: String(f.page) })}
              </p>
            </figure>
          ))}
          <p>
            <strong>{t('cases.next')}</strong> {c.nextStep}
          </p>
          {c.quote ? (
            <figure className="evidence-card">
              <blockquote className="quote">“{c.quote.text}”</blockquote>
              <figcaption className="mt-2 text-[14px] text-[var(--muted)]">
                {c.quote.name}, {c.quote.role}
              </figcaption>
            </figure>
          ) : null}
        </section>
      ))}
      <p className="text-[14px] text-[var(--muted)]">{t('cases.note')}</p>
    </>
  )
}
