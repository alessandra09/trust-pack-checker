import type { ReactNode } from 'react'
import { AI_DRAFTING_VISIBLE, PAID_OFFERS_VISIBLE } from '../app/flags.ts'
import { approvedCases } from '../data/load.ts'
import type { Case } from '../data/schemas.ts'
import { t, type MessageKey } from '../i18n/t.ts'
import { PAGE_PATH, type PageId } from './paths.ts'
import { CasesPage } from './CasesPage.tsx'
import { Art28Page, QuestionnairePage } from './GuidePages.tsx'
import { PilotPage } from './PilotPage.tsx'
import { ReviewPage } from './ReviewPage.tsx'
import { EuDealsPage, EuPackPage } from './EuDealsPage.tsx'
import { TextPage } from './TextPage.tsx'

export type StaticPage = {
  id: PageId
  path: string
  title: string
  description: string
  render: () => ReactNode
}

const page = (
  id: PageId,
  title: MessageKey,
  description: MessageKey,
  render: () => ReactNode,
): StaticPage => ({ id, path: PAGE_PATH[id], title: t(title), description: t(description), render })

/** The prerendered pages. /review exists only with paid offers on; /cases only with an approved case. */
export function staticPages(
  paid: boolean = PAID_OFFERS_VISIBLE,
  shown: Case[] = approvedCases(),
): StaticPage[] {
  return [
    page('pilot', 'page.pilot.title', 'page.pilot.description', () => <PilotPage />),
    page(
      'privacy',
      'trust.privacy.title',
      AI_DRAFTING_VISIBLE ? 'page.privacy.description' : 'page.privacy.descriptionNoAi',
      () => <TextPage id="privacy" />,
    ),
    page('terms', 'trust.terms.title', 'page.terms.description', () => <TextPage id="terms" />),
    page('about', 'page.about.title', 'page.about.description', () => <TextPage id="about" />),
    page('art28', 'page.art28.title', 'page.art28.description', () => <Art28Page />),
    page('questionnaire', 'page.questionnaire.title', 'page.questionnaire.description', () => (
      <QuestionnairePage />
    )),
    ...(paid
      ? [
          page('review', 'review.title', 'review.description', () => <ReviewPage />),
          page('euDeals', 'eu.title', 'eu.description', () => <EuDealsPage />),
          page('euPack', 'eu.pack.title', 'eu.pack.description', () => <EuPackPage />),
        ]
      : []),
    ...(shown.length > 0
      ? [page('cases', 'cases.title', 'cases.description', () => <CasesPage cases={shown} />)]
      : []),
  ]
}

export const STATIC_PAGES: StaticPage[] = staticPages()
