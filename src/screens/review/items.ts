import type { Status } from '../../core/types.ts'
import { art28, consistency, topics } from '../../data/load.ts'
import type { AppState } from '../../app/types.ts'
import { verdictFor } from '../../app/answerStatus.ts'
import type { AnswerStatus } from '../../core/qa/status.ts'

export type Item = {
  id: string
  label: string
  text: string
  status: Status
  topic: string
  reviewed: string
  followUp: boolean
  /** Questionnaire answer from the no-AI path: a keyword match, shown as "Best passage found". */
  best?: boolean
  /** Questionnaire answers only: Supported, Missing or Needs owner (brief 2026-12-08). */
  answer?: AnswerStatus
}

const topicName = (id: string) => topics.topics.find((t) => t.id === id)?.name ?? id

export function itemsFor(state: AppState): Item[] {
  const a = state.analysis
  if (!a) return []
  if (state.tab === 'vendor') {
    // One answer can break two rules (audit 2026-11-30: V08 showed twice, looking like a duplicate),
    // so a repeated question carries the rule title in front of it.
    const perQid = new Map<string, number>()
    for (const f of a.consistency) perQid.set(f.qid, (perQid.get(f.qid) ?? 0) + 1)
    return a.consistency.map((f) => {
      const row = a.vendorRows.find((r) => r.qid === f.qid)
      const rule = consistency.rules.find((r) => r.id === f.ruleId)?.title ?? f.ruleId
      const question = row?.question ?? f.qid
      return {
        id: f.id,
        label: f.qid,
        text: (perQid.get(f.qid) ?? 0) > 1 ? `${rule}: ${question}` : question,
        status: f.status,
        topic: rule,
        reviewed: f.reviewed,
        followUp: !!f.followUp,
      }
    })
  }
  if (state.tab === 'rules') {
    return a.findings.map((f) => {
      const rule = art28.rules.find((r) => r.id === f.ruleId)
      return {
        id: f.id,
        label: rule?.article ?? f.ruleId,
        text: rule?.title ?? f.ruleId,
        status: f.status,
        topic: rule?.class ?? '',
        reviewed: f.reviewed,
        followUp: !!f.followUp,
      }
    })
  }
  return a.questions.flatMap((q) => {
    const ans = a.answers[q.qid]
    return ans
      ? [
          {
            id: q.qid,
            label: q.qid,
            text: q.text,
            status: ans.status,
            best: ans.note === 'possible-passage',
            answer: verdictFor(a, q.qid)?.status ?? 'missing',
            topic: topicName(ans.topic),
            reviewed: ans.reviewed,
            followUp: !!ans.followUp,
          },
        ]
      : []
  })
}

export function filterItems(items: Item[], status: string, search: string): Item[] {
  const s = search.trim().toLowerCase()
  return items.filter(
    (i) =>
      (status === 'all' || i.status === status || i.answer === status) &&
      (s === '' || `${i.label} ${i.text}`.toLowerCase().includes(s)),
  )
}

export function statusCounts(items: Item[]): Record<Status, number> {
  const c: Record<Status, number> = {
    FOUND: 0,
    PARTIAL: 0,
    NOT_FOUND: 0,
    CONFLICT: 0,
    NEEDS_HUMAN: 0,
  }
  for (const i of items) c[i.status]++
  return c
}

export function answerCounts(items: Item[]): Record<AnswerStatus, number> {
  const c: Record<AnswerStatus, number> = { supported: 0, missing: 0, owner: 0 }
  for (const i of items) if (i.answer) c[i.answer]++
  return c
}
