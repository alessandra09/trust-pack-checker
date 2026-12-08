import { findOverclaims, prepareDocuments, type Overclaim } from '../core/qa/overclaim.ts'
import { openItems, type OpenItem } from '../core/qa/openItems.ts'
import { answerVerdict, type AnswerVerdict } from '../core/qa/status.ts'
import { overclaims, owners, topics } from '../data/load.ts'
import type { Analysis } from './types.ts'

// App glue for answer statuses, overclaim warnings and open items (brief 2026-12-08).
// An answer object is replaced, never changed, when the user acts on it, so its verdict can be kept
// (a 2,000 question run would otherwise recompute every verdict on each key press in a draft).
const cache = new WeakMap<Analysis['answers'][string], AnswerVerdict>()

export function verdictFor(analysis: Analysis, qid: string): AnswerVerdict | undefined {
  const a = analysis.answers[qid]
  if (!a) return undefined
  const known = cache.get(a)
  if (known) return known
  const q = analysis.questions.find((x) => x.qid === qid)
  if (!q) return undefined
  const v = answerVerdict(q.text, a, { owners, topics: topics.topics, docNames: analysis.docNames })
  cache.set(a, v)
  return v
}

export function openItemsFor(analysis: Analysis): OpenItem[] {
  return openItems(
    analysis.questions.flatMap((q) => {
      const verdict = verdictFor(analysis, q.qid)
      return verdict ? [{ qid: q.qid, text: q.text, verdict }] : []
    }),
  )
}

const prepared = new WeakMap<Analysis['chunks'], string>()
/** All document text of this run, prepared once, for overclaim checks. */
function documentText(analysis: Analysis): string {
  let text = prepared.get(analysis.chunks)
  if (text === undefined) {
    text = prepareDocuments(analysis.chunks.map((c) => c.text).join('\n'))
    prepared.set(analysis.chunks, text)
  }
  return text
}

export const overclaimsIn = (text: string, analysis: Analysis): Overclaim[] =>
  findOverclaims(text, documentText(analysis), overclaims)
