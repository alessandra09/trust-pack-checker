import { readFileSync } from 'node:fs'
import { strFromU8, unzipSync } from 'fflate'
import { describe, expect, it } from 'vitest'
import { analyzeClient } from '../../src/app/analyzeClient.ts'
import { docxBytes } from '../../src/app/docxReport.ts'
import { buildReport, type ReportInput } from '../../src/app/report.ts'
import { csvToTable } from '../../src/core/ingest/csv.ts'
import { makeDoc } from '../../src/core/ingest/text.ts'
import { detectTable } from '../../src/core/qa/detect.ts'

// SPRINT3 task 6: the Word report has the same text as the HTML report; comments sit on verified quotes.
const read = (p: string) => readFileSync(p, 'utf8')

function vendorInput(runMs?: number): ReportInput {
  const table = csvToTable('questionnaire', 'answers.csv', read('eval/packs/pack-d/answers.csv'))
  const analysis = analyzeClient({
    dpa: makeDoc('dpa', 'DPA', 'dpa', [read('eval/packs/pack-d/docs/dpa.md')]),
    table,
    mapping: detectTable(table),
    answersName: 'answers.csv',
  })
  return {
    analysis: { ...analysis, runMs },
    mode: 'client',
    documents: ['DPA', 'answers.csv'],
    date: '2026-11-28',
  }
}

const decode = (s: string) =>
  s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, '&')
const words = (s: string) => s.replace(/\s+/g, ' ').trim()

function htmlText(html: string): string {
  const body = html.slice(html.indexOf('<body>'))
  return words(decode(body.replace(/<[^>]+>/g, ' ')))
}

async function unpack(input: ReportInput) {
  const files = unzipSync(await docxBytes(input))
  const file = (name: string) => strFromU8(files[name] ?? new Uint8Array())
  return { files, document: file('word/document.xml'), comments: file('word/comments.xml') }
}
const xmlText = (xml: string) =>
  words(decode([...xml.matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>/g)].map((m) => m[1]).join(' ')))

describe('Word report', () => {
  it('is a valid Word package with document, comments and numbering parts', async () => {
    const { files } = await unpack(vendorInput())
    for (const part of [
      '[Content_Types].xml',
      'word/document.xml',
      'word/comments.xml',
      'word/numbering.xml',
    ])
      expect(Object.keys(files)).toContain(part)
  })

  for (const runMs of [undefined, 1234]) {
    it(`has the same text as the HTML report (run time ${runMs ?? 'none'})`, async () => {
      const input = vendorInput(runMs)
      const { document } = await unpack(input)
      expect(xmlText(document)).toBe(htmlText(buildReport(input)))
    })
  }

  it('anchors every comment to a verified quote and labels the draft wording', async () => {
    const input = vendorInput()
    const { document, comments } = await unpack(input)
    const ids = [...document.matchAll(/<w:commentRangeStart w:id="(\d+)"\/>/g)].map((m) => m[1])
    expect(ids.length).toBeGreaterThan(0)
    for (const id of ids) {
      const range = new RegExp(
        `<w:commentRangeStart w:id="${id}"/>([\\s\\S]*?)<w:commentRangeEnd w:id="${id}"/>`,
      ).exec(document)?.[1]
      const quoted = xmlText(range ?? '')
      expect(quoted).toMatch(/^“[\s\S]+”$/)
    }
    expect([...comments.matchAll(/<w:comment /g)]).toHaveLength(ids.length)
    if (/What to ask for/.test(xmlText(comments)))
      expect(xmlText(comments)).toContain('Not legal advice. Not yet reviewed by a lawyer.')
  })

  it('never says compliant, certified or safe in its own wording', async () => {
    const { document, comments } = await unpack(vendorInput())
    const own = xmlText(document + comments).replace(/“[^”]*”/g, '')
    expect(own).not.toMatch(/\b(compliant|certified|safe)\b/i)
  })
})
