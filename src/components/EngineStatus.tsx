import { useEffect } from 'react'
import { loadEngine, useEngineState } from '../app/engine.ts'
import { t } from '../i18n/t.ts'

// Shows whether the tool's parts (parsers and workers) are loaded. Mounting it starts the load.
export function EngineStatus() {
  const state = useEngineState()
  useEffect(() => {
    void loadEngine().catch(() => undefined)
  }, [])
  if (state === 'failed')
    return (
      <p role="alert" className="w-full text-[14px] text-[var(--conflict-fg)]">
        {t('ingest.error.engine')}
      </p>
    )
  return (
    <span role="status" className="engine-status text-[14px] text-[var(--muted)]">
      {t(state === 'ready' ? 'engine.ready' : 'engine.loading')}
    </span>
  )
}
