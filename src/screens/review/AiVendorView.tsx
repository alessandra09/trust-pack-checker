import type { RuleResult } from '../../core/rules/engine.ts'
import { evaluateAllNoAi } from '../../core/rules/engine.ts'
import type { Analysis } from '../../app/types.ts'
import { StatusChip } from '../../components/StatusChip.tsx'
import { aiVendor } from '../../data/load.ts'
import { t } from '../../i18n/t.ts'
import { Passage } from './Passage.tsx'

/** Runs the AI vendor rules on the vendor DPA already loaded; same engine as the Art. 28 check. */
export function runAiVendor(a: Analysis): RuleResult[] {
  return evaluateAllNoAi(aiVendor.rules, a.chunks, a.docNames)
}

// Optional AI vendor addendum check (SPRINT3 task 3). Off until the user runs it; no verdict words.
export function AiVendorView({
  analysis,
  results,
  onRun,
}: {
  analysis: Analysis
  results: RuleResult[] | null
  onRun: (r: RuleResult[]) => void
}) {
  return (
    <div className="flex max-w-[860px] flex-col gap-5">
      <div className="flex flex-col gap-2">
        <span className="kicker">{t('aiv.kicker')}</span>
        <h2 className="text-[22px] font-semibold tracking-tight">{t('aiv.title')}</h2>
        <p>{t('aiv.intro')}</p>
        <p className="text-[14px] text-[var(--muted)]">{t('aiv.note')}</p>
      </div>
      {results === null ? (
        <div>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => onRun(runAiVendor(analysis))}
          >
            {t('aiv.run')}
          </button>
        </div>
      ) : (
        <ol className="flex flex-col gap-4">
          {results.map((f) => {
            const rule = aiVendor.rules.find((r) => r.id === f.ruleId)
            if (!rule) return null
            return (
              <li key={f.ruleId} className="panel flex flex-col gap-2 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[13px] text-[var(--muted)]">{rule.article}</span>
                  <StatusChip status={f.status} />
                  <span className="text-[13px] text-[var(--muted)]">
                    {t(rule.kind === 'core' ? 'aiv.kind.core' : 'aiv.kind.practice')}
                  </span>
                </div>
                <h3 className="font-semibold">{rule.title}</h3>
                <p className="text-[14px]">{rule.requirement}</p>
                {f.status !== 'FOUND' ? (
                  <p className="text-[14px]">
                    <span className="font-semibold">{t('asks.ask')}:</span> {rule.suggestedAsk}{' '}
                    <span className="text-[var(--muted)]">{t('asks.disclaimer')}</span>
                  </p>
                ) : null}
                {f.candidates.length ? (
                  <details>
                    <summary className="btn-link cursor-pointer">
                      {t('evidence.passages')} ({f.candidates.length})
                    </summary>
                    <div className="mt-2 flex flex-col gap-2">
                      {f.candidates.map((c) => (
                        <Passage
                          key={c.chunk.id}
                          chunk={c.chunk}
                          docName={analysis.docNames[c.chunk.docId] ?? c.chunk.docId}
                          query={rule.hints.join(' ')}
                        />
                      ))}
                    </div>
                  </details>
                ) : null}
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}
