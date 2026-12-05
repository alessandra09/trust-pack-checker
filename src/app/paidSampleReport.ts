import type { Doc } from '../core/types.ts'
import { applyReviewerSelections, type ReviewerSelection } from '../core/rules/review.ts'
import { analyzeCompany } from './analyze.ts'
import { AUTHOR } from './config.ts'
import { buildReport } from './report.ts'

// The paid DPA review sample (SPRINT4 task 2): the tool's own HTML export of a fictional DPA from
// eval/fixtures/batch35, plus the reviewer line and "Synthetic sample, not a real client" on every
// page. The reviewer's step is recorded in content/sample-dpa-review/review.json.
// content/sample-dpa-review/ holds the two files (npm run sample-report); a unit test keeps
// them equal to this output. The build serves them at /sample-report/ only when paid offers are on.
export const PAID_SAMPLE_DATE = '2026-12-04'
export const PAID_SAMPLE_SOURCE = 'eval/fixtures/batch35/dpa-04-formal.pdf'
export const PAID_SAMPLE_NAME = 'Driftline DPA (synthetic sample).pdf'

/** The tool's analysis plus the reviewer's selections (content/sample-dpa-review/review.json). */
export function reviewedAnalysis(doc: Doc, selections: ReviewerSelection[]) {
  const a = analyzeCompany({ docs: [doc], table: null, mapping: null })
  return { ...a, findings: applyReviewerSelections(a.findings, a.chunks, a.docNames, selections) }
}

export function paidSampleReport(
  doc: Doc,
  selections: ReviewerSelection[],
  variant: 'page' | 'download',
): string {
  return buildReport({
    analysis: reviewedAnalysis(doc, selections),
    mode: 'company',
    documents: [PAID_SAMPLE_NAME],
    date: PAID_SAMPLE_DATE,
    sample: {
      banner: 'report.paidSampleBanner',
      ...(variant === 'page' ? { backHref: '../' } : {}),
    },
    reviewedBy: AUTHOR.name,
    pageLabel: 'report.syntheticLabel',
    webFonts: variant === 'page',
  })
}
