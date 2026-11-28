import type { BatchRow } from '../core/batch/batch.ts'
import { art28 } from '../data/load.ts'
import { tf } from '../i18n/t.ts'
import { seconds } from '../core/timing/timing.ts'
import { buildBatchReport } from './batchReport.ts'
import { download } from './files.ts'

export const measuredText = (rows: BatchRow[], ms: number) =>
  tf('batch.measured', {
    n: String(rows.filter((r) => r.result).length),
    s: seconds(ms),
  })

const today = () => new Date().toISOString().slice(0, 10)

export async function exportBatchXlsx(rows: BatchRow[], ms: number): Promise<void> {
  const { batchXlsx } = await import('../core/export/batchXlsx.ts')
  const data = await batchXlsx(rows, art28.rules, measuredText(rows, ms))
  download(
    `dpa-batch-${today()}.xlsx`,
    data,
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  )
}

export function exportBatchHtml(rows: BatchRow[], ms: number): void {
  download(
    `dpa-batch-${today()}.html`,
    buildBatchReport(rows, measuredText(rows, ms), today()),
    'text/html',
  )
}
