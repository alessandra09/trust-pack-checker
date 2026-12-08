import { describe, expect, it } from 'vitest'
import { analyzeCompany } from '../../src/app/analyze.ts'
import { openItemsFor, overclaimsIn, verdictFor } from '../../src/app/answerStatus.ts'
import { ingestPasted } from '../../src/core/ingest/index.ts'
import { csvToTable } from '../../src/core/ingest/sheet.ts'
import { detectTable } from '../../src/core/qa/detect.ts'
import { openItemsCsv, openItemsText } from '../../src/core/qa/openItems.ts'
import { placeholder } from '../../src/core/qa/status.ts'

// Acceptance tests 2-6 and 9 of the improvement brief (2026-12-08), on invented documents.
const DPA = `DATA PROCESSING AGREEMENT
1. Subject matter. This agreement sets out the subject matter and duration of the processing.
2. Instructions. The Processor processes personal data only on documented instructions from the Controller.
3. Audits. The Processor allows for and contributes to audits, including inspections.`
const POLICY = `INCIDENT POLICY
1. Breach notification. If a personal data breach affects customer data, we notify the customer without undue delay.
2. Staff. All staff sign a confidentiality agreement before they get access.`

const QUESTIONS = [
  ['Q1', 'Do you encrypt customer data at rest and in transit?'],
  ['Q2', 'How quickly do you notify customers of a personal data breach?'],
  ['Q3', 'Will you sign a HIPAA Business Associate Agreement (BAA)?'],
  ['Q4', 'Is PHI covered?'],
  [
    'Q5',
    'Where is customer data stored, and can the customer choose the region? Please list every country, data centre and backup location that is used for production data, for disaster recovery copies, for support access and for any analytics or logging service, including those of sub-processors and their own sub-processors, and say for each one whether the customer can choose it, whether it can change during the contract and how much notice the customer receives before any change takes effect, with the date of the last change.',
  ],
]
const csv = ['ID,Question,Answer', ...QUESTIONS.map(([id, q]) => `${id},"${q}",`)].join('\n')

function run() {
  const docs = [
    ingestPasted('d1', 'dpa.txt', 'dpa', DPA).doc,
    ingestPasted('d2', 'incident-policy.txt', 'security', POLICY).doc,
  ]
  const table = csvToTable('q', 'questionnaire.csv', csv)
  return analyzeCompany({ docs, table, mapping: detectTable(table) })
}

describe('answer status (Feature A)', () => {
  const a = run()

  it('reads every question, including a short one and one over 300 characters (test 9)', () => {
    expect(a.questions.map((q) => q.qid)).toEqual(['Q1', 'Q2', 'Q3', 'Q4', 'Q5'])
    for (const [id, text] of QUESTIONS)
      expect(a.questions.find((q) => q.qid === id)?.text).toBe(text)
  })

  it('test 2: encryption with no encryption statement is Missing, with no drafted answer', () => {
    const v = verdictFor(a, 'Q1')
    expect(v?.status).toBe('missing')
    expect(v?.quote).toBeUndefined()
    expect(a.answers.Q1?.draft ?? '').toBe('')
    expect(placeholder(v!)).toMatch(/^\[Needs input: encryption/)
  })

  it('test 3: breach notification with the quote is Supported, with the exact quote and file', () => {
    const v = verdictFor(a, 'Q2')
    expect(v?.status).toBe('supported')
    expect(v?.quote?.quote).toBe(
      'If a personal data breach affects customer data, we notify the customer without undue delay.',
    )
    expect(v?.quote?.quote).toContain('we notify the customer without undue delay')
    expect(v?.quote?.docName).toBe('incident-policy.txt')
    expect(v?.quote?.verified).toBe(true)
  })

  it('test 5: HIPAA and BAA questions need US legal counsel', () => {
    for (const id of ['Q3', 'Q4']) {
      const v = verdictFor(a, id)
      expect(v?.status).toBe('owner')
      expect(v?.owner).toBe('Legal (US counsel)')
      expect(v?.note).toBe('HIPAA and BAA questions need legal review.')
    }
  })

  it('test 6 and 9: open items hold every Missing and Needs owner item, grouped, text unchanged', () => {
    const items = openItemsFor(a)
    const open = a.questions.filter((q) => verdictFor(a, q.qid)?.status !== 'supported')
    expect(items.map((i) => i.qid).sort()).toEqual(open.map((q) => q.qid).sort())
    const text = openItemsText(items)
    const csvOut = openItemsCsv(items)
    for (const q of open) {
      expect(text).toContain(q.text)
      expect(csvOut).toContain(`"${q.text.replace(/"/g, '""')}"`)
    }
    expect(text.indexOf('IT (')).toBeLessThan(text.indexOf('Legal ('))
    expect(csvOut.split('\r\n')[0]).toBe(
      '"Owner","Question number","Question","Status","What is missing"',
    )
  })
})

describe('overclaim warning (Feature B)', () => {
  const a = run()

  it('test 4: "We are fully HIPAA compliant" is flagged with a reason and safer wording', () => {
    const found = overclaimsIn('We are fully HIPAA compliant.', a)
    expect(found.map((f) => f.text)).toEqual(['HIPAA compliant'])
    expect(found[0]?.reason.length).toBeGreaterThan(10)
    expect(found[0]?.safer.length).toBeGreaterThan(10)
  })

  it('flags the brief list, case-insensitive', () => {
    const text =
      'We are GDPR-compliant, fully compliant and 100% secure. We never share data, always encrypt it and guarantee uptime. We are ISO 27001 certified and have SOC 2.'
    const ids = overclaimsIn(text, a).map((f) => f.id)
    for (const id of [
      'law-compliant',
      'fully-compliant',
      'fully-secure',
      'never',
      'always',
      'guarantee',
      'iso27001',
      'certified',
      'soc2',
    ])
      expect(ids).toContain(id)
  })

  it('does not flag ISO 27001 or "certified" when a certificate is in the documents', () => {
    const docs = [
      ingestPasted('d1', 'dpa.txt', 'dpa', DPA).doc,
      ingestPasted(
        'd3',
        'iso.txt',
        'security',
        'Certificate of registration: ISO 27001:2022, issued by an accredited certification body to Example Ltd.',
      ).doc,
    ]
    const b = analyzeCompany({ docs, table: null, mapping: null })
    expect(overclaimsIn('We are ISO 27001 certified.', b)).toEqual([])
  })

  it('does not flag "never" in a sentence copied from the documents', () => {
    const docs = [
      ingestPasted('d1', 'privacy.txt', 'privacy', 'We never sell personal data to anyone.').doc,
    ]
    const b = analyzeCompany({ docs, table: null, mapping: null })
    expect(overclaimsIn('We never sell personal data to anyone.', b)).toEqual([])
    expect(overclaimsIn('We never lose data.', b).map((f) => f.id)).toEqual(['never'])
  })
})

describe('open items CSV', () => {
  it('keeps formula-like question text from running in a spreadsheet', () => {
    const csvOut = openItemsCsv([
      {
        qid: '1',
        question: '=HYPERLINK("x")',
        status: 'missing',
        owner: 'IT',
        group: 'IT',
        need: 'x',
      },
    ])
    expect(csvOut).toContain(`"'=HYPERLINK(""x"")"`)
  })
})
