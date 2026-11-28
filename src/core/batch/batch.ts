import type { Rule } from '../../data/schemas.ts'
import { chunkDoc } from '../chunk/chunker.ts'
import { evaluateAllNoAi, type RuleResult } from '../rules/engine.ts'
import type { Chunk, Doc, Status } from '../types.ts'

// Batch mode (SPRINT3 task 2): many DPAs, one table. Pure functions; the app runs checkDpa in workers.

export type BatchResult = { findings: RuleResult[]; chunks: Chunk[] }

export type BatchRow = {
  /** Position in the user's selection, so ties keep the original order. */
  index: number
  name: string
  /** Set when the file could not be read; the row then has no findings. */
  error?: string
  result?: BatchResult
}

export const STATUSES: Status[] = ['FOUND', 'PARTIAL', 'NOT_FOUND', 'CONFLICT', 'NEEDS_HUMAN']
const ISSUES: Status[] = ['NOT_FOUND', 'CONFLICT']

/** The same Art. 28 check as a single-file run: chunk the DPA, evaluate every rule without AI. */
export function checkDpa(doc: Doc, rules: Rule[]): BatchResult {
  const chunks = chunkDoc(doc)
  return { findings: evaluateAllNoAi(rules, chunks, { [doc.id]: doc.name }), chunks }
}

export function statusOf(row: BatchRow, ruleId: string): Status | undefined {
  return row.result?.findings.find((f) => f.ruleId === ruleId)?.status
}

/** Per check, how many documents have each status (the total rows under the table). */
export function totals(
  rows: BatchRow[],
  ruleIds: string[],
): Record<string, Record<Status, number>> {
  return Object.fromEntries(
    ruleIds.map((id) => {
      const counts = Object.fromEntries(STATUSES.map((s) => [s, 0])) as Record<Status, number>
      for (const r of rows) {
        const s = statusOf(r, id)
        if (s) counts[s] += 1
      }
      return [id, counts]
    }),
  )
}

/** Number of checks with "not found in text" or "conflict" among the given checks. */
export function issueCount(row: BatchRow, ruleIds: string[]): number {
  return ruleIds.filter((id) => {
    const s = statusOf(row, id)
    return s !== undefined && ISSUES.includes(s)
  }).length
}

/** Only documents with NOT_FOUND or CONFLICT in at least one of the selected checks. */
export function onlyIssues(rows: BatchRow[], selected: string[]): BatchRow[] {
  return rows.filter((r) => r.result && issueCount(r, selected) > 0)
}

export type SortKey = 'order' | 'name' | 'issues'

/** Sorts a copy; unreadable files always go last, ties keep the user's order. */
export function sortRows(rows: BatchRow[], key: SortKey, ruleIds: string[]): BatchRow[] {
  const cmp = (a: BatchRow, b: BatchRow): number => {
    if (!!a.error !== !!b.error) return a.error ? 1 : -1
    if (key === 'name') return a.name.localeCompare(b.name) || a.index - b.index
    if (key === 'issues')
      return issueCount(b, ruleIds) - issueCount(a, ruleIds) || a.index - b.index
    return a.index - b.index
  }
  return [...rows].sort(cmp)
}
