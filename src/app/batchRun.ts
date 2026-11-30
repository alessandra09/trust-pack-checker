import type { BatchResult, BatchRow } from '../core/batch/batch.ts'
import type { Doc } from '../core/types.ts'
import { loadDocFile } from './files.ts'

// Batch runner (SPRINT3 task 2): a pool of 2 to 4 workers, one file per worker at a time.
// Reading uses the same parsers as a single file; a file that fails is reported and the batch goes on.
export const MAX_FILES = 50

export type Phase = 'waiting' | 'reading' | 'checking' | 'done' | 'error' | 'stopped'
export type FileProgress = { phase: Phase; error?: string }

type HeapPerformance = Performance & {
  memory?: { usedJSHeapSize: number; jsHeapSizeLimit: number }
}

/** True when the page uses more than 70% of the heap it may use (Chromium only; elsewhere false). */
export function heapHigh(perf: HeapPerformance = performance as HeapPerformance): boolean {
  const m = perf.memory
  return !!m && m.usedJSHeapSize > 0.7 * m.jsHeapSizeLimit
}

export function poolSize(cores = navigator.hardwareConcurrency || 2): number {
  return Math.min(4, Math.max(2, cores - 1))
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

export type BatchRun = { cancel: () => void; done: Promise<{ rows: BatchRow[]; ms: number }> }

export function runBatch(
  files: File[],
  onProgress: (index: number, p: FileProgress) => void,
): BatchRun {
  const size = Math.min(poolSize(), Math.max(1, files.length))
  const workers = Array.from(
    { length: size },
    () => new Worker(new URL('./batch.worker.ts', import.meta.url), { type: 'module' }),
  )
  const rows: BatchRow[] = files.map((f, index) => ({ index, name: f.name }))
  let next = 0
  let stopped = false
  const pending = new Set<() => void>()

  const check = (w: Worker, doc: Doc) =>
    new Promise<BatchResult | null>((resolve) => {
      const stop = () => resolve(null)
      pending.add(stop)
      w.onmessage = (e: MessageEvent<{ result?: BatchResult }>) => {
        pending.delete(stop)
        resolve(e.data.result ?? null)
      }
      // A crashed worker (out of memory, failed load) must not leave the run waiting forever.
      w.onerror = () => {
        pending.delete(stop)
        resolve(null)
      }
      w.postMessage({ id: 0, doc })
    })

  const slot = async (w: Worker, n: number) => {
    while (!stopped && next < files.length) {
      // Memory guard: while the heap is high, only the first worker keeps going.
      for (let tries = 0; n > 0 && heapHigh() && tries < 40 && !stopped; tries++) await sleep(250)
      if (stopped) break
      const i = next++
      const file = files[i]
      if (!file) break
      onProgress(i, { phase: 'reading' })
      const loaded = await loadDocFile(file, `b${i}`, 'dpa')
      if (stopped) break
      if (!loaded.doc) {
        rows[i] = { index: i, name: file.name, error: loaded.error ?? 'unknown' }
        onProgress(i, { phase: 'error', error: loaded.error ?? 'unknown' })
        continue
      }
      onProgress(i, { phase: 'checking' })
      const result = await check(w, loaded.doc)
      if (stopped) break
      rows[i] = result
        ? { index: i, name: file.name, result }
        : { index: i, name: file.name, error: 'unknown' }
      onProgress(i, result ? { phase: 'done' } : { phase: 'error', error: 'unknown' })
    }
  }

  const start = performance.now()
  const done = Promise.all(workers.map((w, n) => slot(w, n))).then(() => {
    workers.forEach((w) => w.terminate())
    for (let i = 0; i < files.length; i++)
      if (!rows[i]?.result && !rows[i]?.error) onProgress(i, { phase: 'stopped' })
    return { rows: rows.filter((r) => r.result || r.error), ms: performance.now() - start }
  })
  return {
    cancel: () => {
      stopped = true
      workers.forEach((w) => w.terminate())
      pending.forEach((stop) => stop())
    },
    done,
  }
}
