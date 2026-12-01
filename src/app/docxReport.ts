import {
  CommentRangeEnd,
  CommentRangeStart,
  CommentReference,
  AlignmentType,
  Document,
  LevelFormat,
  HeadingLevel,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
  type ICommentOptions,
  type ParagraphChild,
  ShadingType,
} from 'docx'
import type { Evidence, Status } from '../core/types.ts'
import { PROMPT_VERSION } from '../core/llm/prompts.ts'
import { RULE_COUNTS, art28, askFor, consistency } from '../data/load.ts'
import { needsAsk } from '../core/asks/asks.ts'
import { seconds } from '../core/timing/timing.ts'
import { t, tf, type MessageKey } from '../i18n/t.ts'
import { TOOL_VERSION } from './config.ts'
import type { ReportInput } from './report.ts'
import type { Analysis } from './types.ts'

// Word version of the HTML report (SPRINT3 task 6). Same sections, same text, same order as report.ts.
// Word comments sit on verified quotes only; findings without a quote keep their notes in the text.

const ORDER: Status[] = ['FOUND', 'PARTIAL', 'NOT_FOUND', 'CONFLICT', 'NEEDS_HUMAN']
const status = (s: Status) => t(`status.${s}` as MessageKey)
const ruleTitle = (id: string) => art28.rules.find((r) => r.id === id)?.title ?? id
const check = (id: string) => consistency.rules.find((r) => r.id === id)

type Block = Paragraph | Table

class Comments {
  readonly list: ICommentOptions[] = []
  add(lines: string[]): number {
    const id = this.list.length
    this.list.push({
      id,
      author: t('docx.commentAuthor'),
      initials: 'TPC',
      children: lines.map((l) => new Paragraph(l)),
    })
    return id
  }
}

const p = (text: string, opts: { bold?: string; muted?: boolean } = {}) =>
  new Paragraph({
    children: [
      ...(opts.bold ? [new TextRun({ text: `${opts.bold}: `, bold: true })] : []),
      new TextRun({ text, color: opts.muted ? '555555' : undefined }),
    ],
  })
const MONO = 'Consolas'
const h = (text: string, heading: (typeof HeadingLevel)[keyof typeof HeadingLevel]) =>
  new Paragraph({ text, heading })

/** A verified quote with its source; unverified evidence prints nothing, as in the HTML report. */
function quote(e: Evidence | undefined, comment?: number): Paragraph[] {
  if (!e?.verified) return []
  // Same brand language as the HTML report: the quote on a marker-yellow highlight, then a mono
  // page tag "p. 7 · Document name" like a footnote.
  const page = e.page > 0 ? `${tf('tag.page', { page: String(e.page) })} · ` : ''
  const text = new TextRun({
    text: `“${e.quote}”`,
    italics: true,
    shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'FFE98C' },
  })
  const children: ParagraphChild[] =
    comment === undefined
      ? [text]
      : [
          new CommentRangeStart(comment),
          text,
          new CommentRangeEnd(comment),
          new TextRun({ children: [new CommentReference(comment)] }),
        ]
  return [
    new Paragraph({ children, indent: { left: 240 } }),
    new Paragraph({
      children: [
        new TextRun({ text: page, size: 18, color: '1E3A8A', font: MONO, bold: true }),
        new TextRun({ text: e.docName, size: 18, color: '5A564D', font: MONO }),
      ],
      indent: { left: 240 },
    }),
  ]
}

function askLines(ruleId: string, s: Status): string[] {
  const a = askFor(ruleId)
  if (!a || !needsAsk(s)) return []
  const fallback = a.fallback.replace(/^Business choice:\s*/, '')
  return [
    t('asks.title'),
    t('asks.disclaimer'),
    `${t('asks.draft')}: ${a.draftWording}`,
    `${t('asks.fallback')}: ${fallback}`,
  ]
}

function whatToAsk(ruleId: string, s: Status): Paragraph[] {
  const lines = askLines(ruleId, s)
  if (lines.length === 0) return []
  const [title, disclaimer] = lines
  const a = askFor(ruleId)
  return [
    new Paragraph({ children: [new TextRun({ text: title, bold: true })] }),
    p(disclaimer ?? '', { muted: true }),
    p(a?.draftWording ?? '', { bold: t('asks.draft') }),
    p(a?.fallback.replace(/^Business choice:\s*/, '') ?? '', { bold: t('asks.fallback') }),
  ]
}

// Widths in twentieths of a point (A4 text width 9026): LibreOffice ignores percentage widths.
const COLS = [2708, 1444, 4874]
const cell = (children: Paragraph[], i: number) =>
  new TableCell({
    children: children.length ? children : [new Paragraph('')],
    width: { size: COLS[i] ?? 2708, type: WidthType.DXA },
  })
const table = (head: string[], rows: Paragraph[][][]) =>
  new Table({
    width: { size: 9026, type: WidthType.DXA },
    columnWidths: COLS,
    rows: [
      new TableRow({
        tableHeader: true,
        children: head.map((x, i) => cell([p(x, { muted: true })], i)),
      }),
      ...rows.map((r) => new TableRow({ children: r.map((c, i) => cell(c, i)) })),
    ],
  })

function counts(statuses: Status[]): Paragraph[] {
  return ORDER.map((s) => [s, statuses.filter((x) => x === s).length] as const)
    .filter(([, n]) => n > 0)
    .map(([s, n]) => new Paragraph({ text: `${status(s)} ${n}`, bullet: { level: 0 } }))
}

function vendorSection(a: Analysis, c: Comments): Block[] {
  if (a.consistency.length === 0) return [p(t('vendor.none'))]
  return a.consistency.flatMap((f) => {
    const title = check(f.ruleId)?.title ?? f.ruleId
    const diff = tf(`vendor.kind.${f.kind}` as MessageKey, f.detail)
    const ask = check(f.ruleId)?.suggestedAsk
    const note = f.answer?.verified
      ? c.add([title, diff, ...(ask ? [`${t('vendor.ask')}: ${ask}`] : [])])
      : undefined
    const contract = f.contract.flatMap((e) => quote(e))
    return [
      h(`${title} ${status(f.status)}`, HeadingLevel.HEADING_3),
      new Paragraph({ children: [new TextRun({ text: diff, bold: true })] }),
      h(t('vendor.answer'), HeadingLevel.HEADING_4),
      ...quote(f.answer, note),
      h(t('vendor.contract'), HeadingLevel.HEADING_4),
      ...(contract.length ? contract : [p(t('report.noContractQuote'), { muted: true })]),
    ]
  })
}

function rulesSection(a: Analysis, c: Comments): Block[] {
  const rows = a.findings.map((f) => {
    const shown = f.status === 'FOUND' || f.status === 'PARTIAL' ? f.evidence : []
    const lines = askLines(f.ruleId, f.status)
    const first = shown.findIndex((e) => e.verified)
    const note = first >= 0 && lines.length ? c.add([ruleTitle(f.ruleId), ...lines]) : undefined
    const ev = shown.flatMap((e, i) => quote(e, i === first ? note : undefined))
    const ask =
      f.status !== 'FOUND' && f.suggestedAsk ? [p(f.suggestedAsk, { bold: t('vendor.ask') })] : []
    return [
      [p(ruleTitle(f.ruleId))],
      [p(status(f.status))],
      [...ev, ...ask, ...whatToAsk(f.ruleId, f.status)],
    ]
  })
  return [table([t('report.col.element'), t('report.col.result'), t('report.col.evidence')], rows)]
}

function answersSection(a: Analysis): Block[] {
  const rows = a.questions.flatMap((q) => {
    const ans = a.answers[q.qid]
    if (!ans) return []
    const draft = ans.draft ? [p(ans.draft)] : []
    return [
      [[p(q.text)], [p(status(ans.status))], [...draft, ...ans.evidence.flatMap((e) => quote(e))]],
    ]
  })
  return [
    table(
      [t('report.answers.col.question'), t('report.col.result'), t('report.answers.col.answer')],
      rows,
    ),
  ]
}

function gapsSection(a: Analysis): Block[] {
  const gaps = a.findings.filter((f) => f.status === 'NOT_FOUND')
  if (gaps.length === 0) return [p(t('report.gapsNone'))]
  return gaps.map((f) => new Paragraph({ text: ruleTitle(f.ruleId), bullet: { level: 0 } }))
}

function asksSection(a: Analysis): Block[] {
  const asks = [
    ...a.consistency.flatMap((f) => check(f.ruleId)?.suggestedAsk ?? []),
    ...a.findings.filter((f) => f.status !== 'FOUND').flatMap((f) => f.suggestedAsk ?? []),
  ]
  return [...new Set(asks)].map(
    (q) => new Paragraph({ text: q, numbering: { reference: 'asks', level: 0 } }),
  )
}

/** Builds the Word document. Text equals buildReport's text; Word comments are extra. */
export function buildDocx({ analysis: a, mode, documents, date }: ReportInput): Document {
  const vendor = mode === 'client'
  const c = new Comments()
  const all = [
    ...a.findings.map((f) => f.status),
    ...a.consistency.map((f) => f.status),
    ...Object.values(a.answers).map((x) => x.status),
  ]
  const section = (title: string, body: Block[]) => [h(title, HeadingLevel.HEADING_2), ...body]
  const body: Block[] = [
    h(t('report.title'), HeadingLevel.HEADING_1),
    p(
      `${t('report.date')}: ${date} · ${t('report.mode')}: ${t(vendor ? 'report.mode.client' : 'report.mode.company')}`,
      { muted: true },
    ),
    p(`${t('report.documents')}: ${documents.join(', ')}`, { muted: true }),
    ...(a.runMs !== undefined
      ? [p(tf('run.measured', { s: seconds(a.runMs) }), { muted: true })]
      : []),
    p(tf('report.version', { tool: TOOL_VERSION, prompt: PROMPT_VERSION }), { muted: true }),
    p(`${t('report.disclaimer')} ${t('report.method')}`),
    ...section(t('report.summaryTitle'), counts(all)),
    ...(vendor
      ? section(t('report.vendorTitle'), [
          p(t('vendor.checks'), { muted: true }),
          ...vendorSection(a, c),
        ])
      : []),
    ...section(tf('report.rulesTitle', RULE_COUNTS), rulesSection(a, c)),
    ...section(t('report.gapsTitle'), gapsSection(a)),
    ...(vendor ? section(t('report.asksTitle'), asksSection(a)) : []),
    ...(!vendor && a.questions.length > 0
      ? section(t('report.answersTitle'), answersSection(a))
      : []),
    ...section(t('notChecked.title'), [p(t('notChecked.body'))]),
    p(t('report.disclaimer'), { muted: true }),
  ]
  return new Document({
    creator: t('app.name'),
    title: t('report.title'),
    comments: { children: c.list },
    numbering: {
      config: [
        {
          reference: 'asks',
          levels: [
            { level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.START },
          ],
        },
      ],
    },
    styles: { default: { document: { run: { font: 'Calibri', size: 22 } } } },
    sections: [{ children: body }],
  })
}

export async function docxBytes(input: ReportInput): Promise<Uint8Array> {
  return new Uint8Array(await Packer.toArrayBuffer(buildDocx(input)))
}
