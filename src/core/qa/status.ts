import type { OwnerGroup, OwnersFile } from '../../data/answerSchemas.ts'
import type { Topic } from '../../data/schemas.ts'
import { verifyQuote } from '../llm/verifyQuote.ts'
import { matchHints } from '../rules/candidates.ts'
import type { Answer, Chunk, Evidence } from '../types.ts'
import { bestMatch } from './best.ts'
import { contentTerms } from './terms.ts'

// Answer status per question (improvement brief, 2026-12-08, Feature A). It sits on top of the
// evidence status and never changes it. Hard rule: no verified quote means no "supported".
export type AnswerStatus = 'supported' | 'missing' | 'owner'
export type AnswerVerdict = {
  status: AnswerStatus
  /** Suggested owner as shown to the user, for example "IT" or "Legal (US counsel)". */
  owner: string
  group: OwnerGroup
  /** What is missing, in a few words. */
  need: string
  /** Set only for "supported": a quote that verifyQuote confirmed in the cited passage. */
  quote?: Evidence
  /** Extra line for the user, for example the HIPAA note. */
  note?: string
}
type VerdictAnswer = Pick<Answer, 'status' | 'evidence' | 'source' | 'note'> & {
  topic: string
  passages: Chunk[]
  warnings?: string[]
}
export type VerdictContext = {
  owners: OwnersFile
  topics: Topic[]
  docNames: Record<string, string>
}

const plain = (text: string) => text.replace(/^#{1,6}\s+/gm, '')

/** Without AI: the passage sentence that best matches the question, if it is about the topic. */
export function keywordQuote(
  question: string,
  a: VerdictAnswer,
  ctx: VerdictContext,
): Evidence | undefined {
  if (a.status !== 'PARTIAL' || a.note !== 'possible-passage') return undefined
  const hints = ctx.topics.find((t) => t.id === a.topic)?.hints ?? []
  const need = contentTerms(question).size <= 2 ? 1 : 2
  let best: { chunk: Chunk; sentence: string; score: number } | undefined
  for (const chunk of a.passages) {
    const m = bestMatch(question, plain(chunk.text))
    if (m && m.score > (best?.score ?? 0)) best = { chunk, ...m }
  }
  if (!best || best.score < need) return undefined
  // The sentence itself must be about the topic, not only share words with the question.
  if (hints.length > 0 && matchHints(best.sentence, hints).length === 0) return undefined
  if (!verifyQuote(best.sentence, best.chunk.text)) return undefined
  return {
    chunkId: best.chunk.id,
    docName: ctx.docNames[best.chunk.docId] ?? best.chunk.docId,
    page: best.chunk.page,
    quote: best.sentence,
    verified: true,
  }
}

/** The quote that supports a FOUND answer: verified, and really inside its passage. */
function foundQuote(a: VerdictAnswer): Evidence | undefined {
  if (a.status !== 'FOUND') return undefined
  return a.evidence.find((e) => e.verified)
}

export function personFact(question: string, owners: OwnersFile) {
  return owners.personFacts.find((p) => matchHints(question, p.patterns).length > 0)
}

export function answerVerdict(
  question: string,
  a: VerdictAnswer,
  ctx: VerdictContext,
): AnswerVerdict {
  const topic = ctx.owners.topics[a.topic] ?? { group: 'Other' as const, need: 'an answer' }
  const base = { owner: topic.group, group: topic.group, need: topic.need }
  const fact = personFact(question, ctx.owners)
  if (fact)
    return {
      status: 'owner',
      owner: fact.owner,
      group: fact.group,
      need: fact.note,
      note: fact.note,
    }
  if (a.status === 'CONFLICT')
    return { status: 'owner', ...base, need: 'the documents disagree; confirm which is right' }
  if (a.status === 'NEEDS_HUMAN' && a.warnings?.includes('quote-not-verified'))
    return { status: 'owner', ...base, need: `${topic.need} (the AI quote failed the check)` }
  if (a.status === 'PARTIAL' && a.source === 'llm')
    return { status: 'owner', ...base, need: `${topic.need} (only part is in the documents)` }
  const quote = foundQuote(a) ?? keywordQuote(question, a, ctx)
  if (quote) return { status: 'supported', ...base, quote }
  return { status: 'missing', ...base }
}

/** The text shown instead of a drafted answer when there is no supporting quote. */
export function placeholder(v: AnswerVerdict): string {
  return v.status === 'owner'
    ? `[Needs input from ${v.owner}: ${v.need}]`
    : `[Needs input: ${v.need}]`
}
