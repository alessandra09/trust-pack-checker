/// <reference lib="webworker" />
import { checkDpa } from '../core/batch/batch.ts'
import type { Doc } from '../core/types.ts'
import { art28 } from '../data/load.ts'

// Runs the Art. 28 check for one document off the main thread (SPRINT3 task 2). No network access.
self.onmessage = (e: MessageEvent<{ id: number; doc: Doc }>) => {
  const { id, doc } = e.data
  try {
    self.postMessage({ id, result: checkDpa(doc, art28.rules) })
  } catch {
    self.postMessage({ id, error: 'unknown' })
  }
}
