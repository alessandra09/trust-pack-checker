import { AI_PROVIDER } from './config.ts'
import { AI_DRAFTING_VISIBLE } from './flags.ts'

// Strict CSP (SPEC 5.1): no third-party scripts, fonts or analytics. With AI drafting off (default
// since 2026-12-08) the page may connect to its own origin only; with it on, also to the AI provider.
export function buildCsp(aiDrafting: boolean = AI_DRAFTING_VISIBLE): string {
  return [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    aiDrafting ? `connect-src 'self' ${AI_PROVIDER.origin}` : "connect-src 'self'",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'none'",
  ].join('; ')
}
