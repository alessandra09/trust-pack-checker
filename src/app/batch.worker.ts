/// <reference lib="webworker" />
import { checkDpa } from '../core/batch/batch.ts'
import type { Doc } from '../core/types.ts'
import { art28 } from '../data/load.ts'

// Runs the Art. 28 check for one document off the main thread (SPRINT3 task 2). No network access.
// A ping answers "ready", so the page knows this worker's script loaded (src/app/engine.ts).
self.onmessage = (e: MessageEvent<{ ping?: boolean; id: number; doc: Doc }>) => {
  if (e.data.ping) {
    self.postMessage({ ready: true })
    return
  }
  const { id, doc } = e.data
  try {
    self.postMessage({ id, result: checkDpa(doc, art28.rules) })
  } catch {
    self.postMessage({ id, error: 'unknown' })
  }
}
