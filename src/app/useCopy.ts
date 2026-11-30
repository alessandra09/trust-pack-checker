import { useState } from 'react'
import { t } from '../i18n/t.ts'
import { copyText, type CopyState } from './clipboard.ts'

/** Copy button state: "copied" only after the browser confirmed the copy. */
export function useCopy(): [CopyState, (text: string) => void] {
  const [state, setState] = useState<CopyState>('idle')
  const copy = (text: string) => {
    void copyText(text).then((ok) => setState(ok ? 'copied' : 'failed'))
  }
  return [state, copy]
}

/** Button or status text for a copy action; a failed copy says so instead of "Copied". */
export function copyLabel(state: CopyState, idle: string, done: string): string {
  if (state === 'copied') return done
  if (state === 'failed') return t('action.copyFailed')
  return idle
}
