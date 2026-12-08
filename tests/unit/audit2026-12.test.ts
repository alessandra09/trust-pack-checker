import { describe, expect, it } from 'vitest'
import { decodeText } from '../../src/core/ingest/decode.ts'
import { ingestDocument, ingestTable } from '../../src/core/ingest/index.ts'
import { csvToTable } from '../../src/core/ingest/sheet.ts'
import { detectTable, extractQuestions } from '../../src/core/qa/detect.ts'
import { overclaims, owners, topics } from '../../src/data/load.ts'

// Bugs found in the P0 audit of 2026-12-08 (CHANGELOG.md), one test each.
const adapters = {
  loadPdf: () => Promise.reject(new Error('not used')),
  docxToHtml: () => Promise.reject(new Error('not used')),
} as unknown as Parameters<typeof ingestDocument>[4]

describe('questionnaire rows are not lost as section titles', () => {
  const csv = [
    'ID,Question,Answer',
    'A,Access control,',
    '1,SSO supported?,',
    `2,"${'Describe your encryption. '.repeat(14).trim()}",`,
    '3,The supplier must encrypt customer data at rest.,',
    '4,Do you run penetration tests every year?,',
    '5,Do you keep audit logs of administrator access?,',
  ].join('\n')
  const table = csvToTable('q', 'q.csv', csv)
  const qs = extractQuestions(table, detectTable(table)!)

  it('keeps short questions, questions over 300 characters and numbered requirements', () => {
    expect(qs.map((q) => q.qid)).toEqual(['1', '2', '3', '4', '5'])
    expect(qs[1]?.text.length).toBeGreaterThan(300)
  })

  it('still treats a short label without a question mark as a section', () => {
    expect(qs[0]?.section).toBe('Access control')
  })
})

describe('text encodings', () => {
  const text = 'The processor deletes all data within 30 days.'

  it('reads UTF-16 text files saved by Windows Notepad', async () => {
    const bytes = new Uint8Array([0xff, 0xfe, ...[...text].flatMap((c) => [c.charCodeAt(0), 0])])
    const r = await ingestDocument('x', 'dpa.txt', 'dpa', bytes, adapters)
    expect(r.doc.text).toBe(text)
    expect(r.warnings).toEqual([])
  })

  it('reads a windows-1251 CSV with Cyrillic text and warns that the encoding was guessed', async () => {
    const bytes = new Uint8Array([
      0x49, 0x44, 0x2c, 0x51, 0x0a, 0x31, 0x2c, 0xd8, 0xe8, 0xf4, 0xf0, 0x3f,
    ])
    const r = await ingestTable('c', 'q.csv', bytes)
    expect(r.table.sheets[0]?.rows[1]?.cells[1]).toBe('Шифр?')
    expect(r.warnings).toEqual(['encoding_guessed'])
  })

  it('keeps UTF-8 Ukrainian text, apostrophes included, unchanged', () => {
    const uk = "Пам'ять і обробка даних"
    expect(decodeText(new TextEncoder().encode(uk))).toEqual({ text: uk, guessed: false })
  })
})

describe('owners and overclaim data', () => {
  it('gives every topic an owner', () => {
    for (const t of topics.topics) expect(owners.topics[t.id]).toBeDefined()
  })

  it('reasons and safer wording avoid banned words and long dashes', () => {
    for (const c of overclaims.claims)
      for (const text of [c.reason, c.safer]) {
        expect(text).not.toMatch(/\b(compliant|certified|safe|guaranteed)\b|—/i)
      }
  })
})
