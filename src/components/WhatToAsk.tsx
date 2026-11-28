import { useState } from 'react'
import { askPlainText, type AskLabels } from '../core/asks/asks.ts'
import { askFor } from '../data/load.ts'
import { t } from '../i18n/t.ts'

export const askLabels = (): AskLabels => ({
  title: t('asks.title'),
  why: t('asks.why'),
  ask: t('asks.ask'),
  draft: t('asks.draft'),
  fallback: t('asks.fallback'),
  disclaimer: t('asks.disclaimer'),
})

// Collapsed "What to ask for" panel (SPRINT3 task 1). The caller decides when to show it (never FOUND).
// A native <details> keeps it keyboard accessible with no extra code.
export function WhatToAsk({ ruleId, heading }: { ruleId: string; heading: string }) {
  const [copied, setCopied] = useState(false)
  const a = askFor(ruleId)
  if (!a) return null
  const fallback = a.fallback.replace(/^Business choice:\s*/, '')
  return (
    <details className="ask-panel">
      <summary className="ask-summary">{t('asks.title')}</summary>
      <div className="flex flex-col gap-3 pt-3 text-[14px]">
        <p className="kicker !text-[12px]">{t('asks.disclaimer')}</p>
        <dl className="flex flex-col gap-2">
          <dt className="font-semibold">{t('asks.why')}</dt>
          <dd>{a.why}</dd>
          <dt className="font-semibold">{t('asks.ask')}</dt>
          <dd>{a.ask}</dd>
          <dt className="font-semibold">{t('asks.draft')}</dt>
          <dd className="quote !text-[15px]">{a.draftWording}</dd>
          <dt className="font-semibold">{t('asks.fallback')}</dt>
          <dd className="text-[var(--muted)]">{fallback}</dd>
        </dl>
        <div className="flex items-center gap-3">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              void navigator.clipboard.writeText(askPlainText(heading, a, askLabels()))
              setCopied(true)
            }}
          >
            {t('asks.copy')}
          </button>
          <span role="status" className="text-[14px] text-[var(--muted)]">
            {copied ? t('asks.copied') : ''}
          </span>
        </div>
      </div>
    </details>
  )
}
