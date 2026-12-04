import type { Chunk, Finding } from '../types.ts'
import { verifyQuote } from '../llm/verifyQuote.ts'

// The reviewer's step (SPRINT4 paid review): a person reads the document and marks a check as found
// or partly found with a quote they selected. The quote still passes the hard gate: it must be
// verbatim in a chunk of the document, or the selection is refused (SPEC 6.2, CLAUDE.md rule 1).
export type ReviewerSelection = { ruleId: string; status: 'FOUND' | 'PARTIAL'; quote: string }

export function applyReviewerSelections<F extends Finding>(
  findings: F[],
  chunks: Chunk[],
  docNames: Record<string, string>,
  selections: ReviewerSelection[],
): F[] {
  return findings.map((f) => {
    const sel = selections.find((s) => s.ruleId === f.ruleId)
    if (!sel) return f
    const chunk = chunks.find((c) => verifyQuote(sel.quote, c.text))
    if (!chunk) throw new Error(`Quote for ${sel.ruleId} is not verbatim in the document`)
    return {
      ...f,
      status: sel.status,
      severity: 'INFO',
      evidence: [
        {
          chunkId: chunk.id,
          docName: docNames[chunk.docId] ?? chunk.docId,
          page: chunk.page,
          quote: sel.quote,
          verified: true,
        },
      ],
    }
  })
}
