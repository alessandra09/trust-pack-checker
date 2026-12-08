// SPRINT4 safety switch. Build with PAID_OFFERS_VISIBLE=true to show the paid review offer (the
// /review page, prices, the paid sample report and their links). Anything else, including unset,
// keeps the site as it was: free tool plus free pilot. Works in the browser (Vite exposes the
// variable through envPrefix) and in the Node prerender script.
type Meta = { env?: { PAID_OFFERS_VISIBLE?: string } }
type Env = { process?: { env: Record<string, string | undefined> } }

/** Only the exact text "true" turns paid offers on. */
export const parseFlag = (value: string | undefined): boolean => value === 'true'

export const PAID_OFFERS_VISIBLE: boolean = parseFlag(
  (import.meta as Meta).env?.PAID_OFFERS_VISIBLE ??
    (globalThis as Env).process?.env.PAID_OFFERS_VISIBLE,
)

// Owner's decision 2026-12-08: AI drafting is hidden and the security policy allows no request to
// the AI provider, so no document text can leave the browser. Build with AI_DRAFTING_VISIBLE=true
// to bring the optional AI mode back (it still asks for consent before any call).
type AiMeta = { env?: { AI_DRAFTING_VISIBLE?: string } }
export const AI_DRAFTING_VISIBLE: boolean = parseFlag(
  (import.meta as AiMeta).env?.AI_DRAFTING_VISIBLE ??
    (globalThis as Env).process?.env.AI_DRAFTING_VISIBLE,
)
