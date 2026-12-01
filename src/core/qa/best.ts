import { contentTerms, sharedTerms } from './terms.ts'

// No-AI demo (owner's approval 2026-12-01): the sentence of a retrieved passage that shares the most
// meaningful words with the question, shown highlighted as "Best passage found". It is a keyword
// match, never a verified answer: the status stays PARTIAL and nothing here can make it FOUND.

/** Sentences of `text` as exact substrings, so the caller can find and mark them in the passage. */
export function sentences(text: string): string[] {
  return text
    .split(/(?<=[\p{L})][.;!?])\s+|\n+/u)
    .map((s) => s.replace(/^#+\s*/, '').trim())
    .filter((s) => s.length > 0 && text.includes(s))
}

/** The sentence with the most question words (at least one) and its score. Ties: the first. */
export function bestMatch(
  question: string,
  text: string,
): { sentence: string; score: number } | undefined {
  const terms = contentTerms(question)
  let best: { sentence: string; score: number } | undefined
  for (const s of sentences(text)) {
    const score = sharedTerms(terms, s)
    if (score > (best?.score ?? 0)) best = { sentence: s, score }
  }
  return best
}

export const bestSentence = (question: string, text: string): string | undefined =>
  bestMatch(question, text)?.sentence

/** Index of the passage whose best sentence shares the most question words (first on ties). */
export function bestPassageIndex(question: string, texts: string[]): number {
  let at = -1
  let top = 0
  texts.forEach((text, i) => {
    const score = bestMatch(question, text)?.score ?? 0
    if (score > top) {
      top = score
      at = i
    }
  })
  return at
}
