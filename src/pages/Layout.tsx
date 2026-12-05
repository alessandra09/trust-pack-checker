import { AUTHOR } from '../app/config.ts'
import { BrandMark } from '../components/BrandMark.tsx'
import { ThemeToggle } from '../components/ThemeToggle.tsx'
import type { ReactNode } from 'react'
import { t } from '../i18n/t.ts'
import { BASE, href, PAGE_PATH, SAMPLE_REPORT_PATH } from './paths.ts'
import { PAID_OFFERS_VISIBLE } from '../app/flags.ts'
import { approvedCases } from '../data/load.ts'

// Shell for the prerendered static pages (pilot, privacy, terms, about, guides).
export function SiteFooterLinks({
  paid = PAID_OFFERS_VISIBLE,
  cases = approvedCases().length > 0,
}: {
  paid?: boolean
  cases?: boolean
}) {
  const links: [string, string][] = [
    [href(PAGE_PATH.pilot), t('nav.pilot')],
    // SPRINT4: paid reviews only with the flag on; case studies only once one is approved.
    ...(paid ? ([[href(PAGE_PATH.review), t('nav.paid')]] as [string, string][]) : []),
    ...(cases ? ([[href(PAGE_PATH.cases), t('nav.cases')]] as [string, string][]) : []),
    [href(SAMPLE_REPORT_PATH), t('nav.sample')],
    [`${BASE}#how-it-was-tested`, t('nav.tested')],
    [href(PAGE_PATH.art28), t('page.art28.short')],
    [href(PAGE_PATH.questionnaire), t('page.questionnaire.short')],
    [href(PAGE_PATH.about), t('nav.about')],
    [href(PAGE_PATH.privacy), t('nav.privacy')],
    [href(PAGE_PATH.terms), t('nav.terms')],
    ...(AUTHOR.email
      ? ([[`mailto:${AUTHOR.email}`, `${t('nav.email')}: ${AUTHOR.email}`]] as [string, string][])
      : []),
  ]
  return (
    <nav aria-label={t('nav.footer')} className="flex flex-wrap gap-x-4 gap-y-1">
      {links.map(([to, label]) => (
        <a
          key={to}
          href={to}
          className="inline-flex min-h-11 items-center hover:underline md:min-h-0"
        >
          {label}
        </a>
      ))}
    </nav>
  )
}

export function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="skip-link">
        {t('nav.skip')}
      </a>
      <header className="app-header flex items-center gap-3 px-4 py-3 min-[420px]:gap-4 min-[420px]:px-6">
        <a
          href={BASE}
          className="flex min-w-0 items-center gap-2.5 text-[16px] font-semibold tracking-tight whitespace-nowrap"
          aria-label={t('nav.home')}
        >
          <BrandMark size={28} />
          {t('app.name')}
        </a>
        <div className="ml-auto flex items-center gap-3 min-[420px]:gap-4">
          {AUTHOR.email ? (
            <a
              href={`mailto:${AUTHOR.email}`}
              className="inline-flex min-h-11 items-center text-[14px] text-[var(--muted)] hover:text-[var(--text)]"
            >
              {t('nav.email')}
            </a>
          ) : null}
          <ThemeToggle />
        </div>
      </header>
      <main id="main" className="flex-1">
        <article className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-6 py-12 leading-relaxed">
          {children}
        </article>
      </main>
      <footer className="flex flex-col gap-1 border-t border-[var(--border)] px-6 py-3 text-[13px] text-[var(--muted)]">
        <p>
          {t('footer.disclaimer')} {t('footer.rulesNotReviewed')}
        </p>
        <SiteFooterLinks />
      </footer>
    </div>
  )
}

export function PageTitle({ children }: { children: ReactNode }) {
  return <h1 className="page-title">{children}</h1>
}

export function H2({ children }: { children: ReactNode }) {
  return <h2 className="page-h2">{children}</h2>
}
