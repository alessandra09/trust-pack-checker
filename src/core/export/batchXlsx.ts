import ExcelJS from 'exceljs'
import type { Rule } from '../../data/schemas.ts'
import { statusOf, totals, STATUSES, type BatchRow } from '../batch/batch.ts'
import { DISCLAIMER, STATUS_LABEL } from './labels.ts'

// Batch spreadsheet (SPRINT3 task 2): one summary sheet, then one sheet per readable document.
// Without AI there are no verified quotes, so the passage column says what it is: a possible passage.

/** Excel sheet names: at most 31 characters, none of []:*?/\ and unique within the workbook. */
export function sheetName(name: string, n: number, used: Set<string>): string {
  const base = `${n}. ${name.replace(/[[\]:*?/\\]/g, '_')}`.slice(0, 31)
  let out = base
  for (let i = 2; used.has(out.toLowerCase()); i++) out = `${base.slice(0, 27)} (${i})`
  used.add(out.toLowerCase())
  return out
}

export const PASSAGE_HEADER = 'Possible passage (not a verified quote)'

export async function batchXlsx(
  rows: BatchRow[],
  rules: Rule[],
  measured: string,
): Promise<Uint8Array> {
  const wb = new ExcelJS.Workbook()
  const ids = rules.map((r) => r.id)
  const summary = wb.addWorksheet('Summary')
  summary.addRow(['Document', ...rules.map((r) => `${r.article} ${r.title}`)])
  summary.getRow(1).font = { bold: true }
  for (const r of rows)
    summary.addRow([
      r.name,
      ...ids.map((id) => {
        const s = statusOf(r, id)
        return s ? STATUS_LABEL[s] : r.error ? 'Could not be read' : ''
      }),
    ])
  const sum = totals(rows, ids)
  for (const s of STATUSES)
    if (ids.some((id) => (sum[id]?.[s] ?? 0) > 0))
      summary.addRow([`Total: ${STATUS_LABEL[s]}`, ...ids.map((id) => sum[id]?.[s] ?? 0)])
  summary.addRow([])
  summary.addRow([measured])
  summary.addRow([DISCLAIMER])
  summary.getColumn(1).width = 36

  const used = new Set(['summary'])
  rows.forEach((r, n) => {
    if (!r.result) return
    const ws = wb.addWorksheet(sheetName(r.name, n + 1, used))
    ws.addRow(['Document', r.name])
    ws.addRow(['Check', 'Article', 'Status', PASSAGE_HEADER, 'Page'])
    ws.getRow(2).font = { bold: true }
    for (const rule of rules) {
      const f = r.result.findings.find((x) => x.ruleId === rule.id)
      if (!f) continue
      const top = f.candidates[0]?.chunk
      ws.addRow([
        rule.title,
        rule.article,
        STATUS_LABEL[f.status],
        top ? top.text.slice(0, 500) : '',
        top ? top.page : '',
      ])
    }
    ws.getColumn(1).width = 34
    ws.getColumn(4).width = 80
    ws.getColumn(4).alignment = { wrapText: true, vertical: 'top' }
  })
  return new Uint8Array(await wb.xlsx.writeBuffer())
}
