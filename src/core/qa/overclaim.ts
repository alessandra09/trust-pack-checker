import type { OverclaimsFile } from '../../data/answerSchemas.ts'
import { normalizeForQuote } from '../llm/verifyQuote.ts'

// Overclaim warning (improvement brief, 2026-12-08, Feature B): risky words in a drafted or pasted
// answer, unless the uploaded documents back them. Plain text matching, no model.
export type Overclaim = {
  id: string
  /** The words as written in the answer. */
  text: string
  start: number
  end: number
  reason: string
  safer: string
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
/** "gdpr compliant" also matches "GDPR-compliant" and "GDPR  compliant". */
function termRegex(term: string): RegExp {
  const body = term.trim().split(/\s+/).map(escape).join('[\\s\\-]+')
  return new RegExp(`(?<![\\p{L}\\p{N}])${body}(?![\\p{L}\\p{N}])`, 'giu')
}

/** The sentence around position `at`, as written. */
function sentenceAt(text: string, at: number): string {
  const before = text.slice(0, at)
  const start = Math.max(before.lastIndexOf('. '), before.lastIndexOf('\n')) + 1
  const rest = text.slice(at)
  const m = /[.!?](\s|$)|\n/.exec(rest)
  return text.slice(start, m ? at + m.index + 1 : text.length).trim()
}

/** Document text in the form findOverclaims compares against; prepare it once per run. */
export const prepareDocuments = (text: string): string => normalizeForQuote(text)

/** `docs` comes from prepareDocuments. */
export function findOverclaims(answer: string, docs: string, data: OverclaimsFile): Overclaim[] {
  const out: Overclaim[] = []
  for (const claim of data.claims) {
    if (
      claim.check === 'evidence' &&
      (claim.evidence ?? []).some((w) => docs.includes(normalizeForQuote(w)))
    )
      continue
    for (const term of claim.terms) {
      for (const m of answer.matchAll(termRegex(term))) {
        const start = m.index
        const end = start + m[0].length
        if (out.some((o) => start < o.end && end > o.start)) continue
        if (claim.check === 'quote') {
          const s = normalizeForQuote(sentenceAt(answer, start))
          if (s.length >= 12 && docs.includes(s)) continue
        }
        out.push({ id: claim.id, text: m[0], start, end, reason: claim.reason, safer: claim.safer })
      }
    }
  }
  return out.sort((a, b) => a.start - b.start)
}

/** Splits text into plain and flagged parts, for highlighting. */
export function splitByClaims(
  text: string,
  claims: Overclaim[],
): { text: string; claim?: Overclaim }[] {
  const parts: { text: string; claim?: Overclaim }[] = []
  let at = 0
  for (const c of claims) {
    if (c.start > at) parts.push({ text: text.slice(at, c.start) })
    parts.push({ text: text.slice(c.start, c.end), claim: c })
    at = c.end
  }
  if (at < text.length) parts.push({ text: text.slice(at) })
  return parts
}
