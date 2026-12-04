import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  PAID_SAMPLE_DATE,
  PAID_SAMPLE_NAME,
  PAID_SAMPLE_SOURCE,
  paidSampleReport,
  reviewedAnalysis,
} from '../../src/app/paidSampleReport.ts'
import { buildReport } from '../../src/app/report.ts'
import { ingestDocument } from '../../src/core/ingest/index.ts'
import { applyReviewerSelections, type ReviewerSelection } from '../../src/core/rules/review.ts'
import { nodeAdapters } from '../helpers/nodeAdapters.ts'

// SPRINT4 task 2: the paid review sample is the tool's own export plus the reviewer line and labels.
const { selections } = JSON.parse(
  readFileSync('content/sample-dpa-review/review.json', 'utf8'),
) as {
  selections: ReviewerSelection[]
}
const load = async () =>
  (
    await ingestDocument(
      'dpa',
      PAID_SAMPLE_NAME,
      'dpa',
      new Uint8Array(readFileSync(PAID_SAMPLE_SOURCE)),
      nodeAdapters,
    )
  ).doc
const LABEL = 'Synthetic sample, not a real client.'

describe('paid sample report', () => {
  it('the files in content/ are the current tool output', async () => {
    const doc = await load()
    expect(readFileSync('content/sample-dpa-review/index.html', 'utf8')).toBe(
      paidSampleReport(doc, selections, 'page'),
    )
    expect(readFileSync('content/sample-dpa-review/download.html', 'utf8')).toBe(
      paidSampleReport(doc, selections, 'download'),
    )
  })

  it('equals the export a client gets, plus the reviewer line and the sample labels', async () => {
    const doc = await load()
    const sample = paidSampleReport(doc, selections, 'download')
    const exported = buildReport({
      analysis: reviewedAnalysis(doc, selections),
      mode: 'company',
      documents: [PAID_SAMPLE_NAME],
      date: PAID_SAMPLE_DATE,
    })
    const body = (html: string) =>
      html
        .slice(html.indexOf('</h1>'))
        .replace(/\n<p class="reviewer">[^<]*<\/p>/, '')
        .replace(/\n<p class="pagelabel every">[^<]*<\/p>/, '')
    expect(body(sample)).toBe(body(exported))
  })

  it('has every required part and is labelled at the top and bottom', async () => {
    const html = paidSampleReport(await load(), selections, 'page')
    expect(html).toContain('Reviewed by Oleksandra Hordieieva using Trust Pack Checker.')
    expect(html.split(LABEL).length - 1).toBeGreaterThanOrEqual(3)
    expect(html).toContain('Date: 2026-12-04')
    expect(html).toContain('Draft for human review. Not legal advice.')
    expect(html).toContain('What to ask for')
    expect(html).toContain('<b>p. 2</b>')
    expect(html).not.toMatch(/<script/i)
    expect(html).not.toMatch(/\b(src|href)="https?:/i)
    const text = html.replace(/<[^>]+>/g, ' ')
    for (const w of [
      /\bcompliant\b/i,
      /\bcertified\b/i,
      /\bsafe\b/i,
      /\bguaranteed\b/i,
      /\bapproved\b/i,
    ])
      expect(text).not.toMatch(w)
  })

  it('the downloaded copy has no link back (it is opened from disk)', async () => {
    const html = paidSampleReport(await load(), selections, 'download')
    expect(html).not.toContain('href="../"')
  })
})

describe('reviewer selections', () => {
  it('refuse a quote that is not verbatim in the document', async () => {
    const a = reviewedAnalysis(await load(), [])
    expect(() =>
      applyReviewerSelections(a.findings, a.chunks, a.docNames, [
        { ruleId: 'A28-3-a', status: 'FOUND', quote: 'The Processor may do anything it likes' },
      ]),
    ).toThrow(/not verbatim/)
  })

  it('keep the page of the chunk the quote came from', async () => {
    const a = reviewedAnalysis(await load(), selections)
    const f = a.findings.find((x) => x.ruleId === 'P-SUBLIST')
    expect(f?.status).toBe('PARTIAL')
    expect(f?.evidence[0]?.verified).toBe(true)
    expect(f?.evidence[0]?.page).toBe(2)
  })
})
