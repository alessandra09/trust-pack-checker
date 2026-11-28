import { readFileSync, readdirSync } from 'node:fs'
import ExcelJS from 'exceljs'
import { describe, expect, it } from 'vitest'
import { analyzeCompany } from '../../src/app/analyze.ts'
import { buildBatchReport } from '../../src/app/batchReport.ts'
import {
  checkDpa,
  issueCount,
  onlyIssues,
  sortRows,
  statusOf,
  totals,
  type BatchRow,
} from '../../src/core/batch/batch.ts'
import { batchXlsx, sheetName } from '../../src/core/export/batchXlsx.ts'
import { ingestDocument } from '../../src/core/ingest/index.ts'
import { art28 } from '../../src/data/load.ts'
import { nodeAdapters } from '../helpers/nodeAdapters.ts'

// SPRINT3 task 2: the batch check equals a single-file run, and the table helpers behave.
const DIR = 'eval/fixtures/batch35'
const ids = art28.rules.map((r) => r.id)

async function load(name: string, i: number) {
  const bytes = new Uint8Array(readFileSync(`${DIR}/${name}`))
  return (await ingestDocument(`b${i}`, name, 'dpa', bytes, nodeAdapters)).doc
}

async function rowsFor(names: string[]): Promise<BatchRow[]> {
  return Promise.all(
    names.map(async (name, index) => ({
      index,
      name,
      result: checkDpa(await load(name, index), art28.rules),
    })),
  )
}

describe('batch mode', () => {
  it('gives the same result as a single-file run for every readable fixture', async () => {
    const names = readdirSync(DIR).filter((f) => /^dpa-(0\d|1\d|2\d|3[0-2])/.test(f))
    expect(names).toHaveLength(32)
    for (const [i, name] of names.entries()) {
      const doc = await load(name, i)
      const batch = checkDpa(doc, art28.rules).findings.map((f) => [f.ruleId, f.status])
      const single = analyzeCompany({ docs: [doc], table: null, mapping: null }).findings.map(
        (f) => [f.ruleId, f.status],
      )
      expect(batch).toEqual(single)
    }
  })

  it('counts totals, filters and sorts', async () => {
    const rows = [
      ...(await rowsFor(['dpa-08-plain.md', 'dpa-02-plain.docx', 'dpa-03-british.md'])),
      { index: 3, name: 'broken.pdf', error: 'corrupt' },
    ]
    const sum = totals(rows, ids)
    for (const id of ids) expect(Object.values(sum[id] ?? {}).reduce((a, b) => a + b, 0)).toBe(3)
    const issues = onlyIssues(rows, ids)
    expect(issues.every((r) => issueCount(r, ids) > 0)).toBe(true)
    expect(issues.find((r) => r.error)).toBeUndefined()
    const byIssues = sortRows(rows, 'issues', ids)
    expect(byIssues.at(-1)?.error).toBe('corrupt')
    expect(issueCount(byIssues[0] as BatchRow, ids)).toBeGreaterThanOrEqual(
      issueCount(byIssues[1] as BatchRow, ids),
    )
    expect(sortRows(rows, 'name', ids).map((r) => r.name)).toEqual([
      'dpa-02-plain.docx',
      'dpa-03-british.md',
      'dpa-08-plain.md',
      'broken.pdf',
    ])
  })

  it('writes an XLSX whose summary matches the table', async () => {
    const rows = await rowsFor(['dpa-08-plain.md', 'dpa-02-plain.docx'])
    const wb = new ExcelJS.Workbook()
    await wb.xlsx.load((await batchXlsx(rows, art28.rules, 'measured')).buffer as ArrayBuffer)
    const summary = wb.getWorksheet('Summary')
    expect(wb.worksheets).toHaveLength(3)
    const r2 = summary?.getRow(2).values as unknown[]
    expect(r2[1]).toBe('dpa-08-plain.md')
    const first = rows[0] as BatchRow
    expect(r2.slice(2)).toEqual(
      ids.map((id) => (statusOf(first, id) === 'NOT_FOUND' ? 'Not found in text' : 'Partly found')),
    )
  })

  it('keeps sheet names short, legal and unique', () => {
    const used = new Set<string>()
    const a = sheetName('a/very:long*name?[for] an excel sheet.pdf', 1, used)
    const b = sheetName('a/very:long*name?[for] an excel sheet.pdf', 1, used)
    for (const n of [a, b]) {
      expect(n.length).toBeLessThanOrEqual(31)
      expect(n).not.toMatch(/[[\]:*?/\\]/)
    }
    expect(a).not.toBe(b)
  })

  it('writes a self-contained HTML report with the measured time and escaped names', async () => {
    const rows = [
      ...(await rowsFor(['dpa-03-british.md'])),
      { index: 1, name: '<script>x</script>.pdf', error: 'corrupt' },
    ]
    const html = buildBatchReport(
      rows,
      'Analysed 1 documents in 0.1 seconds on this device.',
      '2026-11-28',
    )
    expect(html).toContain('Analysed 1 documents')
    expect(html).not.toContain('<script>x')
    expect(html).toContain('Not legal advice.')
  })
})
