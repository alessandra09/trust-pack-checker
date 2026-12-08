import { useMemo, useState } from 'react'
import {
  onlyIssues,
  sortRows,
  statusOf,
  totals,
  STATUSES,
  type BatchRow,
  type SortKey,
} from '../../core/batch/batch.ts'
import { StatusChip } from '../../components/StatusChip.tsx'
import { art28 } from '../../data/load.ts'
import { t, tf, type MessageKey } from '../../i18n/t.ts'
import { BatchEvidence } from './BatchEvidence.tsx'
import { exportBatchHtml, exportBatchXlsx, measuredText } from '../../app/batchExport.ts'

const RULES = art28.rules
const IDS = RULES.map((r) => r.id)

export function BatchResults({ rows, ms }: { rows: BatchRow[]; ms: number }) {
  const [sort, setSort] = useState<SortKey>('order')
  const [only, setOnly] = useState(false)
  const [checks, setChecks] = useState<string[]>([])
  const [cell, setCell] = useState<{ row: number; ruleId: string } | null>(null)
  const [exportFailed, setExportFailed] = useState(false)
  const readable = rows.filter((r) => r.result)
  // Files the tool failed on because its own parts did not load are not blamed on the file.
  const engineFailed = rows.some((r) => r.error === 'engine')
  const fileErrors = rows.filter((r) => r.error && r.error !== 'engine')
  const selected = checks.length ? checks : IDS
  const shown = useMemo(
    () => sortRows(only ? onlyIssues(readable, selected) : readable, sort, selected),
    [readable, only, selected, sort],
  )
  const sum = totals(readable, IDS)
  const measured = measuredText(rows, ms)
  const open = cell ? rows.find((r) => r.index === cell.row) : undefined

  const head = (
    <>
      <h2 id="batch-results" className="h2">
        {t('batch.table')}
      </h2>
      {readable.length ? (
        <>
          <p className="font-medium">{measured}</p>
          <p className="text-[14px] text-[var(--muted)]">{t('batch.noAi')}</p>
        </>
      ) : (
        <p className="font-medium">{t('batch.none')}</p>
      )}
      {engineFailed ? (
        <p role="alert" className="panel p-4 text-[14px]">
          {t('ingest.error.engine')}
        </p>
      ) : null}
      {fileErrors.length ? (
        <div role="alert" className="panel p-4 text-[14px]">
          <h3 className="font-semibold">{t('batch.errors')}</h3>
          <ul className="mt-1 list-disc pl-5">
            {fileErrors.map((r) => (
              <li key={r.index}>
                {r.error === 'scanned_pdf'
                  ? `${r.name}: ${t('ingest.error.scanned_pdf')}`
                  : `${r.name} ${t(`ingest.error.${r.error ?? 'unknown'}` as MessageKey)}`}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </>
  )
  // Never report "Analysed 0 documents" as a normal result: with nothing readable, only the reasons show.
  if (!readable.length)
    return (
      <section aria-labelledby="batch-results" className="flex flex-col gap-4">
        {head}
      </section>
    )

  return (
    <section aria-labelledby="batch-results" className="flex flex-col gap-4">
      {head}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[14px]">
        <label className="flex items-center gap-2">
          {t('batch.sort')}
          <select
            className="input"
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
          >
            <option value="order">{t('batch.sort.order')}</option>
            <option value="name">{t('batch.sort.name')}</option>
            <option value="issues">{t('batch.sort.issues')}</option>
          </select>
        </label>
        <label className="flex min-h-11 items-center gap-2">
          <input type="checkbox" checked={only} onChange={(e) => setOnly(e.target.checked)} />
          {t('batch.filter.only')}
        </label>
        <details className="relative">
          <summary className="btn-link cursor-pointer">
            {t('batch.filter.checks')}:{' '}
            {checks.length
              ? tf('batch.filter.selected', { n: String(checks.length) })
              : t('batch.filter.allChecks')}
          </summary>
          <fieldset className="panel absolute z-20 mt-1 grid max-h-80 w-80 gap-1 overflow-y-auto p-3">
            <legend className="sr-only">{t('batch.filter.checks')}</legend>
            {RULES.map((r) => (
              <label key={r.id} className="flex min-h-11 items-center gap-2">
                <input
                  type="checkbox"
                  checked={checks.includes(r.id)}
                  onChange={(e) =>
                    setChecks((c) =>
                      e.target.checked ? [...c, r.id] : c.filter((x) => x !== r.id),
                    )
                  }
                />
                {r.title}
              </label>
            ))}
          </fieldset>
        </details>
        <span className="text-[var(--muted)]" aria-live="polite">
          {tf('batch.shown', { n: String(shown.length), total: String(readable.length) })}
        </span>
      </div>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            setExportFailed(false)
            void exportBatchXlsx(rows, ms).catch(() => setExportFailed(true))
          }}
        >
          {t('batch.export.xlsx')}
        </button>
        <button type="button" className="btn-secondary" onClick={() => exportBatchHtml(rows, ms)}>
          {t('batch.export.html')}
        </button>
        <span role="status" className="self-center text-[14px] text-[var(--muted)]">
          {exportFailed ? t('export.failed') : ''}
        </span>
      </div>
      <div className="batch-scroll" tabIndex={0} role="region" aria-label={t('batch.table')}>
        <table className="batch-table">
          <thead>
            <tr>
              <th scope="col">{t('batch.col.document')}</th>
              {RULES.map((r) => (
                <th key={r.id} scope="col" title={r.title}>
                  <span className="block font-mono text-[12px] text-[var(--muted)]">
                    {r.article}
                  </span>
                  {r.title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((row) => (
              <tr key={row.index}>
                <th scope="row" title={row.name}>
                  {row.name}
                </th>
                {RULES.map((r) => {
                  const s = statusOf(row, r.id)
                  return (
                    <td key={r.id}>
                      {s ? (
                        <button
                          type="button"
                          className="batch-cell"
                          aria-pressed={cell?.row === row.index && cell.ruleId === r.id}
                          aria-label={tf('batch.cell', {
                            doc: row.name,
                            check: r.title,
                            status: t(`status.${s}` as MessageKey),
                          })}
                          onClick={() => setCell({ row: row.index, ruleId: r.id })}
                        >
                          <StatusChip status={s} />
                        </button>
                      ) : null}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
          <tfoot>
            {STATUSES.filter((s) => IDS.some((id) => (sum[id]?.[s] ?? 0) > 0)).map((s) => (
              <tr key={s}>
                <th scope="row">
                  {t('batch.total')}: {t(`status.${s}` as MessageKey)}
                </th>
                {IDS.map((id) => (
                  <td key={id} className="tabular-nums">
                    {sum[id]?.[s] ?? 0}
                  </td>
                ))}
              </tr>
            ))}
          </tfoot>
        </table>
      </div>
      {open?.result && cell ? (
        <BatchEvidence row={open} ruleId={cell.ruleId} onClose={() => setCell(null)} />
      ) : (
        <p className="text-[14px] text-[var(--muted)]">{t('batch.evidence.hint')}</p>
      )}
    </section>
  )
}
