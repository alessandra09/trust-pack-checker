import { OWNER_GROUPS, type OwnerGroup } from '../../data/answerSchemas.ts'
import type { AnswerVerdict } from './status.ts'

// Open-items export (improvement brief, 2026-12-08, Feature C): every Missing and Needs owner item,
// grouped by owner, as text to paste into a message and as CSV. Question text is never changed.
export type OpenItem = {
  qid: string
  question: string
  status: 'missing' | 'owner'
  owner: string
  group: OwnerGroup
  need: string
}

export function openItems(
  rows: { qid: string; text: string; verdict: AnswerVerdict }[],
): OpenItem[] {
  return rows.flatMap(({ qid, text, verdict: v }) =>
    v.status === 'supported'
      ? []
      : [{ qid, question: text, status: v.status, owner: v.owner, group: v.group, need: v.need }],
  )
}

export function groupOpenItems(items: OpenItem[]): { group: OwnerGroup; items: OpenItem[] }[] {
  return OWNER_GROUPS.map((group) => ({
    group,
    items: items.filter((i) => i.group === group),
  })).filter((g) => g.items.length > 0)
}

const STATUS_TEXT = { missing: 'Missing', owner: 'Needs owner' } as const

export function openItemsText(items: OpenItem[]): string {
  return groupOpenItems(items)
    .map(({ group, items: list }) =>
      [
        `${group} (${list.length})`,
        ...list.map(
          (i) =>
            `- ${i.qid}: ${i.question}\n  ${STATUS_TEXT[i.status]}${i.owner !== group ? ` (${i.owner})` : ''}: ${i.need}`,
        ),
      ].join('\n'),
    )
    .join('\n\n')
}

/** A cell that a spreadsheet would run as a formula gets a leading apostrophe (OWASP CSV injection). */
function cell(value: string): string {
  const safe = /^[=+@\t\r]|^-\S/.test(value) ? `'${value}` : value
  return `"${safe.replace(/"/g, '""')}"`
}

export const OPEN_ITEMS_HEADER = [
  'Owner',
  'Question number',
  'Question',
  'Status',
  'What is missing',
]

export function openItemsCsv(items: OpenItem[]): string {
  const rows = groupOpenItems(items).flatMap(({ items: list }) =>
    list.map((i) => [i.owner, i.qid, i.question, STATUS_TEXT[i.status], i.need]),
  )
  return [OPEN_ITEMS_HEADER, ...rows].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n'
}
