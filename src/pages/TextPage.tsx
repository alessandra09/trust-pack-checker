import { AUTHOR } from '../app/config.ts'
import { AI_DRAFTING_VISIBLE } from '../app/flags.ts'
import { EmailLine } from '../components/EmailLine.tsx'
import { t, type MessageKey } from '../i18n/t.ts'
import { H2, PageTitle } from './Layout.tsx'
import { href, PAGE_PATH } from './paths.ts'

// Privacy, terms and about: paragraphs from en.json; keys with ".h." are headings;
// "{about}" in a paragraph becomes a link to the About page.

export const TEXT_PAGES = {
  privacy: {
    title: 'trust.privacy.title',
    updated: AI_DRAFTING_VISIBLE ? '2026-11-29' : '2026-12-08',
    parts: [
      'trust.privacy.p1',
      'trust.privacy.provider',
      'trust.privacy.h.tool',
      'trust.privacy.p2',
      'trust.privacy.p3',
      'trust.privacy.p4',
      'trust.privacy.p5',
      'trust.privacy.h.pilot',
      'trust.privacy.p6',
      'trust.privacy.basis',
      'trust.privacy.recipients',
      'trust.privacy.retention',
      'trust.privacy.p7',
    ],
  },
  terms: {
    title: 'trust.terms.title',
    updated: AI_DRAFTING_VISIBLE ? '2026-11-29' : '2026-12-08',
    parts: [
      'trust.terms.p1',
      'trust.terms.p2',
      'trust.terms.p3',
      'trust.terms.p4',
      'trust.terms.p5',
    ],
  },
  about: {
    title: 'page.about.title',
    updated: '2026-11-27',
    parts: [
      'page.about.p1',
      'page.about.p2',
      'page.about.p3',
      'page.about.h.contact',
      'trust.contact.p1',
      'trust.contact.p2',
    ],
  },
} satisfies Record<string, { title: MessageKey; updated: string; parts: MessageKey[] }>

/** With AI drafting off (owner, 2026-12-08) the AI paragraphs give way to their "NoAi" versions. */
const NO_AI: Partial<Record<MessageKey, MessageKey>> = {
  'trust.privacy.p3': 'trust.privacy.p3NoAi',
  'trust.privacy.p4': 'trust.privacy.p4NoAi',
  'trust.terms.p3': 'trust.terms.p3NoAi',
}
export const aiText = (k: MessageKey, ai: boolean = AI_DRAFTING_VISIBLE): MessageKey =>
  ai ? k : (NO_AI[k] ?? k)

function Para({ text }: { text: string }) {
  const [before, after] = text.split('{about}')
  if (after === undefined) return <p>{text}</p>
  return (
    <p>
      {before}
      <a href={href(PAGE_PATH.about)} className="underline">
        {t('trust.privacy.aboutLink')}
      </a>
      {after}
    </p>
  )
}

export function TextPage({ id }: { id: keyof typeof TEXT_PAGES }) {
  const page = TEXT_PAGES[id]
  return (
    <>
      <PageTitle>{t(page.title)}</PageTitle>
      <p className="text-[14px] text-[var(--muted)]">
        {t('trust.updated')}: {page.updated}
      </p>
      {page.parts.map((k: MessageKey) =>
        k.includes('.h.') ? <H2 key={k}>{t(k)}</H2> : <Para key={k} text={t(aiText(k))} />,
      )}
      {id === 'about' ? (
        <>
          <EmailLine />
          {AUTHOR.linkedin ? (
            <a href={AUTHOR.linkedin} rel="noreferrer noopener" className="btn-link self-start">
              {t('trust.contact.linkedin')}
            </a>
          ) : null}
        </>
      ) : null}
    </>
  )
}
