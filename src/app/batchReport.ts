import { statusOf, totals, STATUSES, type BatchRow } from '../core/batch/batch.ts'
import type { Status } from '../core/types.ts'
import { art28 } from '../data/load.ts'
import { t, type MessageKey } from '../i18n/t.ts'
import { REPORT_FONTS, whatToAsk } from './report.ts'

// Batch HTML report (SPRINT3 task 2): self-contained, no script, every value escaped.
const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c,
  )
const label = (s: Status) => esc(t(`status.${s}` as MessageKey))

export function buildBatchReport(rows: BatchRow[], measured: string, date: string): string {
  const rules = art28.rules
  const ids = rules.map((r) => r.id)
  const sum = totals(rows, ids)
  const head = `<tr><th>${esc(t('batch.col.document'))}</th>${rules.map((r) => `<th>${esc(r.title)}</th>`).join('')}</tr>`
  const body = rows
    .map((r) => {
      const cells = ids.map((id) => {
        const s = statusOf(r, id)
        return `<td class="${s ?? ''}">${s ? label(s) : ''}</td>`
      })
      const err = r.error
        ? `<td colspan="${ids.length}">${esc(t('batch.phase.error'))}</td>`
        : cells.join('')
      return `<tr><th>${esc(r.name)}</th>${err}</tr>`
    })
    .join('\n')
  const foot = STATUSES.filter((s) => ids.some((id) => (sum[id]?.[s] ?? 0) > 0))
    .map(
      (s) =>
        `<tr><th>${esc(t('batch.total'))}: ${label(s)}</th>${ids.map((id) => `<td>${sum[id]?.[s] ?? 0}</td>`).join('')}</tr>`,
    )
    .join('')
  const details = rows
    .filter((r) => r.result)
    .map((r) => {
      const items = (r.result?.findings ?? [])
        .filter((f) => f.status !== 'PARTIAL' && f.status !== 'FOUND')
        .map((f) => {
          const rule = rules.find((x) => x.id === f.ruleId)
          return `<li><strong>${esc(rule?.title ?? f.ruleId)}</strong>: ${label(f.status)}${whatToAsk(f.ruleId, f.status)}</li>`
        })
      return `<section><h3>${esc(r.name)}</h3>${items.length ? `<ul>${items.join('')}</ul>` : `<p class="muted">${esc(t('report.gapsNone'))}</p>`}</section>`
    })
    .join('\n')
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<title>${esc(t('batch.title'))}</title>
<style>body{font:14px/1.5 ${REPORT_FONTS.sans};margin:24px;color:#1b1a17}h1,h2,h3{font-family:${REPORT_FONTS.serif};font-weight:600}table{border-collapse:collapse;font-size:12px}th,td{border:1px solid #cfc8b8;padding:4px 6px;text-align:left;vertical-align:top}.NOT_FOUND{background:#e7e5e0}.CONFLICT{background:#fbe0dc}.PARTIAL{background:#fbefc9}.FOUND{background:#dcf2e3}.muted{color:#5a564d}.wta{margin:6px 0}</style></head><body>
<h1>${esc(t('batch.title'))}</h1>
<p class="muted">${esc(t('report.date'))}: ${esc(date)}</p>
<p>${esc(measured)}</p>
<p class="muted">${esc(t('batch.noAi'))}</p>
<table><thead>${head}</thead><tbody>${body}</tbody><tfoot>${foot}</tfoot></table>
<h2>${esc(t('report.gapsTitle'))}</h2>
${details}
<footer><p class="muted">${esc(t('footer.disclaimer'))} ${esc(t('footer.rulesNotReviewed'))}</p></footer>
</body></html>`
}
