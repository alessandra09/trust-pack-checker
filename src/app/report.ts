import type { Evidence, Status } from '../core/types.ts'
import { PROMPT_VERSION } from '../core/llm/prompts.ts'
import { RULE_COUNTS, art28, askFor, consistency } from '../data/load.ts'
import { needsAsk } from '../core/asks/asks.ts'
import { seconds } from '../core/timing/timing.ts'
import { t, tf, type MessageKey } from '../i18n/t.ts'
import { MARK_LIGHT, markSvg } from '../components/BrandMark.tsx'
import { TOOL_VERSION } from './config.ts'
import type { Analysis, Mode } from './types.ts'

// Self-contained printable HTML report (SPRINT2 task 3). Document text is untrusted, so every value is
// escaped, the file carries no script and makes no requests. Only verified quotes are printed as quotes.

export type ReportInput = {
  analysis: Analysis
  mode: Mode
  documents: string[]
  date: string
  /** Sample report only: banner text and a link back to the site (none in a downloaded copy). */
  sample?: { backHref?: string; banner?: MessageKey }
  /** Paid review (SPRINT4): "Reviewed by {name} using Trust Pack Checker." under the title. */
  reviewedBy?: string
  /** Printed on every page, top and bottom (SPRINT4 sample: "Synthetic sample, not a real client."). */
  pageLabel?: MessageKey
  /** Served on the site (sample reports): load the site's own fonts from ../fonts/. A downloaded or
   *  exported file loads nothing and falls back to the same families if installed, then system fonts. */
  webFonts?: boolean
}

const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c,
  )
const tx = (k: MessageKey) => esc(t(k))
const ORDER: Status[] = ['FOUND', 'PARTIAL', 'NOT_FOUND', 'CONFLICT', 'NEEDS_HUMAN']
const chip = (s: Status) => `<span class="chip ${s}">${esc(t(`status.${s}` as MessageKey))}</span>`
const ruleTitle = (id: string) => art28.rules.find((r) => r.id === id)?.title ?? id
const check = (id: string) => consistency.rules.find((r) => r.id === id)

/** Prints a quote only when verifyQuote confirmed it; otherwise nothing. */
export function quote(e: Evidence | undefined): string {
  if (!e?.verified) return ''
  // Page tag first, like a footnote: "p. 7 · Document name" (owner's brand pass 2026-12-01).
  const page = e.page > 0 ? `<b>${esc(tf('tag.page', { page: String(e.page) }))}</b> · ` : ''
  return `<blockquote><span class="hl">“${esc(e.quote)}”</span><cite>${page}${esc(e.docName)}</cite></blockquote>`
}

function counts(statuses: Status[]): string {
  const items = ORDER.map((s) => [s, statuses.filter((x) => x === s).length] as const)
    .filter(([, n]) => n > 0)
    .map(([s, n]) => `<li>${chip(s)} ${n}</li>`)
  return `<ul class="counts">${items.join('')}</ul>`
}

function vendorSection(a: Analysis): string {
  if (a.consistency.length === 0) return `<p>${tx('vendor.none')}</p>`
  return a.consistency
    .map(
      (f) => `<article>
<h3>${esc(check(f.ruleId)?.title ?? f.ruleId)} ${chip(f.status)}</h3>
<p class="diff">${esc(tf(`vendor.kind.${f.kind}` as MessageKey, f.detail))}</p>
<div class="pair"><div><h4>${tx('vendor.answer')}</h4>${quote(f.answer)}</div>
<div><h4>${tx('vendor.contract')}</h4>${f.contract.map(quote).join('') || `<p class="muted">${tx('report.noContractQuote')}</p>`}</div></div>
</article>`,
    )
    .join('\n')
}

function rulesSection(a: Analysis): string {
  const rows = a.findings.map((f) => {
    const ev = f.status === 'FOUND' || f.status === 'PARTIAL' ? f.evidence.map(quote).join('') : ''
    const ask =
      f.status !== 'FOUND' && f.suggestedAsk
        ? `<p class="ask"><strong>${tx('vendor.ask')}:</strong> ${esc(f.suggestedAsk)}</p>`
        : ''
    return `<tr><td>${esc(ruleTitle(f.ruleId))}</td><td>${chip(f.status)}</td><td>${ev}${ask}${whatToAsk(f.ruleId, f.status)}</td></tr>`
  })
  return `<table><thead><tr><th>${tx('report.col.element')}</th><th>${tx('report.col.result')}</th><th>${tx('report.col.evidence')}</th></tr></thead><tbody>${rows.join('\n')}</tbody></table>`
}

/** "What to ask for" in the report (SPRINT3 task 1): only for findings with something to fix. */
export function whatToAsk(ruleId: string, status: Status): string {
  const a = askFor(ruleId)
  if (!a || !needsAsk(status)) return ''
  const fallback = a.fallback.replace(/^Business choice:\s*/, '')
  return `<details class="wta" open><summary>${tx('asks.title')}</summary>
<p class="muted">${tx('asks.disclaimer')}</p>
<p><strong>${tx('asks.draft')}:</strong> ${esc(a.draftWording)}</p>
<p><strong>${tx('asks.fallback')}:</strong> ${esc(fallback)}</p></details>`
}

function answersSection(a: Analysis): string {
  const rows = a.questions.flatMap((q) => {
    const ans = a.answers[q.qid]
    if (!ans) return []
    const draft = ans.draft ? `<p>${esc(ans.draft)}</p>` : ''
    return [
      `<tr><td>${esc(q.text)}</td><td>${chip(ans.status)}</td><td>${draft}${ans.evidence.map(quote).join('')}</td></tr>`,
    ]
  })
  return `<table><thead><tr><th>${tx('report.answers.col.question')}</th><th>${tx('report.col.result')}</th><th>${tx('report.answers.col.answer')}</th></tr></thead><tbody>${rows.join('\n')}</tbody></table>`
}

function gapsSection(a: Analysis): string {
  const gaps = a.findings.filter((f) => f.status === 'NOT_FOUND')
  if (gaps.length === 0) return `<p>${tx('report.gapsNone')}</p>`
  return `<ul>${gaps.map((f) => `<li>${esc(ruleTitle(f.ruleId))}</li>`).join('')}</ul>`
}

function asksSection(a: Analysis): string {
  const asks = [
    ...a.consistency.flatMap((f) => check(f.ruleId)?.suggestedAsk ?? []),
    ...a.findings.filter((f) => f.status !== 'FOUND').flatMap((f) => f.suggestedAsk ?? []),
  ]
  return `<ol>${[...new Set(asks)].map((q) => `<li>${esc(q)}</li>`).join('')}</ol>`
}

export function buildReport({
  analysis: a,
  mode,
  documents,
  date,
  sample,
  reviewedBy,
  pageLabel,
  webFonts,
}: ReportInput): string {
  const vendor = mode === 'client'
  const all = [
    ...a.findings.map((f) => f.status),
    ...a.consistency.map((f) => f.status),
    ...Object.values(a.answers).map((x) => x.status),
  ]
  const section = (title: string, body: string) => `<section><h2>${title}</h2>${body}</section>`
  const parts = [
    section(tx('report.summaryTitle'), counts(all)),
    vendor
      ? section(
          tx('report.vendorTitle'),
          `<p class="muted">${tx('vendor.checks')}</p>${vendorSection(a)}`,
        )
      : '',
    section(esc(tf('report.rulesTitle', RULE_COUNTS)), rulesSection(a)),
    section(tx('report.gapsTitle'), gapsSection(a)),
    vendor ? section(tx('report.asksTitle'), asksSection(a)) : '',
    !vendor && a.questions.length > 0 ? section(tx('report.answersTitle'), answersSection(a)) : '',
    section(tx('notChecked.title'), `<p>${tx('notChecked.body')}</p>`),
  ]
  const back = sample?.backHref ? ` <a href="${esc(sample.backHref)}">${tx('report.back')}</a>` : ''
  const banner = sample
    ? `<p class="banner">${tx(sample.banner ?? 'report.sampleBanner')}${back}</p>`
    : ''
  const label = pageLabel ? `<p class="pagelabel">${tx(pageLabel)}</p>` : ''
  const reviewer = reviewedBy
    ? `\n<p class="reviewer">${esc(tf('report.reviewedBy', { name: reviewedBy }))}</p>`
    : ''
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'${webFonts ? "; font-src 'self'" : ''}">
<title>${tx('report.title')}</title>
<style>${webFonts ? FONT_FACES : ''}${STYLE}${reviewedBy || pageLabel ? PAID_STYLE : ''}</style></head><body>
${label}${banner}
<header><h1>${LOGO}${tx('report.title')}</h1>${reviewer}
<p class="muted">${tx('report.date')}: ${esc(date)} · ${tx('report.mode')}: ${tx(vendor ? 'report.mode.client' : 'report.mode.company')}</p>
<p class="muted">${tx('report.documents')}: ${documents.map(esc).join(', ')}</p>${a.runMs !== undefined ? `\n<p class="muted">${esc(tf('run.measured', { s: seconds(a.runMs) }))}</p>` : ''}
<p class="muted">${esc(tf('report.version', { tool: TOOL_VERSION, prompt: PROMPT_VERSION }))}</p>
<p class="note">${tx('report.disclaimer')} ${tx('report.method')}</p></header>
${parts.filter(Boolean).join('\n')}
<footer class="muted">${tx('report.disclaimer')}</footer>${pageLabel ? `\n<p class="pagelabel every">${tx(pageLabel)}</p>` : ''}
</body></html>
`
}

// The logo with fixed colours (the file loads no stylesheet).
const LOGO = markSvg(MARK_LIGHT, 28)

// Brand palette and type system (src/styles/tokens.css): ink blue, marker yellow, paper cream,
// graphite; Source Serif 4 headings and quotes, Inter text, IBM Plex Mono labels. A downloaded file may
// load nothing (CSP default-src 'none'), so each stack falls back to installed or system fonts.
export const REPORT_FONTS = {
  serif: `'Source Serif 4','Iowan Old Style',Georgia,'Times New Roman',serif`,
  sans: `Inter,ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif`,
  mono: `'IBM Plex Mono',ui-monospace,'SF Mono',Menlo,Consolas,monospace`,
}
const { serif: SERIF, sans: SANS, mono: MONO } = REPORT_FONTS

// The site copies these three Latin files to dist/fonts/ (scripts/prerender.tsx).
export const REPORT_FONT_FILES = [
  'source-serif-4-latin-wght-normal.woff2',
  'inter-latin-wght-normal.woff2',
  'ibm-plex-mono-latin-400-normal.woff2',
] as const
const face = (family: string, file: string, weight: string) =>
  `@font-face{font-family:'${family}';font-style:normal;font-display:swap;font-weight:${weight};src:url('../fonts/${file}') format('woff2')}`
const FONT_FACES =
  [
    face('Source Serif 4', REPORT_FONT_FILES[0], '200 900'),
    face('Inter', REPORT_FONT_FILES[1], '100 900'),
    face('IBM Plex Mono', REPORT_FONT_FILES[2], '400'),
  ].join('\n') + '\n'

const STYLE = `body{font:14px/1.55 ${SANS};font-feature-settings:'cv11','ss01';color:#1b1a17;background:#f4f2ed;max-width:900px;margin:24px auto;padding:0 20px;-webkit-font-smoothing:antialiased}
h1,h2,h3{font-family:${SERIF};font-weight:600;letter-spacing:-.01em;text-wrap:balance}
h1{font-size:28px;line-height:1.15;margin:0 0 4px;display:flex;align-items:center;gap:10px}h2{font-size:21px;margin:28px 0 8px;border-bottom:1px solid #e6e1d5;padding-bottom:4px}
h3{font-size:16px;margin:16px 0 4px}h4{font-size:12px;text-transform:uppercase;color:#5a564d;margin:4px 0}
header p{margin:2px 0}.muted{color:#5a564d}.note{background:#ece9e2;padding:8px 12px;border-radius:8px;margin-top:8px}
.banner{background:#fff6d1;border:1px solid #e6c200;padding:8px 12px;border-radius:8px;font-weight:500}
a{color:#1e3a8a}
table{width:100%;border-collapse:collapse}th,td{text-align:left;vertical-align:top;padding:6px 8px;border-bottom:1px solid #e6e1d5}
th{font-size:12px;color:#5a564d}td:first-child{width:30%}td:nth-child(2){width:16%;white-space:nowrap}
blockquote{margin:4px 0;padding:6px 10px;border-left:3px solid #1e3a8a;background:#fdfcf9;font-family:${SERIF};font-size:15px}
.hl{background:linear-gradient(rgb(255 224 102/.7),rgb(255 224 102/.7)) 0 88%/100% 72% no-repeat}
cite{display:block;margin-top:2px;font:12px/1.5 ${MONO};color:#5a564d;font-style:normal}cite b{color:#1e3a8a;font-weight:600}
.chip{display:inline-block;font:12px/1.6 ${MONO};padding:1px 8px;border-radius:10px;background:#e7e5e0}
.FOUND{background:#dcf2e3;color:#14532d}.PARTIAL{background:#fbefc9;color:#713f12}.NOT_FOUND,.CONFLICT{background:#fbe0dc;color:#8f1d1d}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:12px}.diff{font-weight:500}
.counts{list-style:none;padding:0;display:flex;gap:16px;flex-wrap:wrap}.ask{margin:4px 0;font-size:13px}.wta{margin:6px 0;font-size:13px}.wta summary{font-weight:600}
article{border-bottom:1px solid #e6e1d5;padding-bottom:8px}footer{margin-top:32px;font-size:12px}
@media (max-width:600px){body{padding:0 12px}th,td{padding:6px 4px;overflow-wrap:anywhere}td:nth-child(2){white-space:normal}.pair{grid-template-columns:1fr}}
@media print{body{margin:0;max-width:none;background:#fff}.banner a{display:none}article,tr,blockquote{break-inside:avoid}h2{break-after:avoid}.hl{-webkit-print-color-adjust:exact;print-color-adjust:exact}}`

// Paid review extras (SPRINT4), added only to reports that use them so earlier reports stay the same.
// The bottom label repeats on every printed page.
const PAID_STYLE = `
.pagelabel{font:12px/1.5 ${MONO};color:#5a564d;text-transform:uppercase;letter-spacing:.04em;margin:8px 0}.reviewer{font-weight:600;margin:4px 0}
@media print{.every{position:fixed;bottom:0;left:0;right:0;margin:0;background:#fff;text-align:center}body{padding-bottom:24px}}`
