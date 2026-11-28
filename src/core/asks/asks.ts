import type { Status } from '../types.ts'

// "What to ask for" (SPRINT3 task 1). Pure helpers: which findings get the panel, and its plain text.
export type AskEntry = {
  why: string
  ask: string
  draftWording: string
  fallback: string
}

export type AskLabels = {
  title: string
  why: string
  ask: string
  draft: string
  fallback: string
  disclaimer: string
}

/** Only findings with something to fix get a "What to ask for" panel; never FOUND. */
export function needsAsk(status: Status): boolean {
  return status === 'PARTIAL' || status === 'NOT_FOUND' || status === 'CONFLICT'
}

/** The text the Copy button puts on the clipboard: plain text, no markup. */
export function askPlainText(heading: string, a: AskEntry, l: AskLabels): string {
  return [
    `${l.title}: ${heading}`,
    `${l.why}: ${a.why}`,
    `${l.ask}: ${a.ask}`,
    `${l.draft}: ${a.draftWording}`,
    `${l.fallback}: ${a.fallback.replace(/^Business choice:\s*/, '')}`,
    l.disclaimer,
  ].join('\n')
}
