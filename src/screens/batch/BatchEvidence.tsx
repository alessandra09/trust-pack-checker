import { useEffect, useRef } from 'react'
import type { BatchRow } from '../../core/batch/batch.ts'
import { needsAsk } from '../../core/asks/asks.ts'
import { StatusChip } from '../../components/StatusChip.tsx'
import { WhatToAsk } from '../../components/WhatToAsk.tsx'
import { art28 } from '../../data/load.ts'
import { t } from '../../i18n/t.ts'
import { Passage } from '../review/Passage.tsx'

// The evidence behind one cell of the batch table: read-only, the same passages as a single-file run.
export function BatchEvidence({
  row,
  ruleId,
  onClose,
}: {
  row: BatchRow
  ruleId: string
  onClose: () => void
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  const rule = art28.rules.find((r) => r.id === ruleId)
  const f = row.result?.findings.find((x) => x.ruleId === ruleId)
  useEffect(() => {
    heading.current?.focus()
  }, [row.index, ruleId])
  if (!rule || !f) return null
  return (
    <section className="panel flex flex-col gap-3 p-5" aria-labelledby="batch-evidence">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-[14px] text-[var(--muted)]">{rule.article}</span>
        <StatusChip status={f.status} />
        <button type="button" className="btn-link ml-auto" onClick={onClose}>
          {t('batch.evidence.close')}
        </button>
      </div>
      <h3 id="batch-evidence" ref={heading} tabIndex={-1} className="text-[18px] font-semibold">
        {row.name}: {rule.title}
      </h3>
      <p className="text-[14px]">{rule.requirement}</p>
      {needsAsk(f.status) ? <WhatToAsk ruleId={rule.id} heading={rule.title} /> : null}
      {f.candidates.length ? (
        <>
          <h4 className="font-semibold">{t('batch.evidence.passages')}</h4>
          {f.candidates.map((c) => (
            <Passage
              key={c.chunk.id}
              chunk={c.chunk}
              docName={row.name}
              query={rule.hints.join(' ')}
            />
          ))}
        </>
      ) : (
        <p className="text-[14px] text-[var(--muted)]">{t('batch.evidence.none')}</p>
      )}
    </section>
  )
}
