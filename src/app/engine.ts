import { useSyncExternalStore } from 'react'
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import type { IngestAdapters } from '../core/ingest/index.ts'

// The tool engine (parsers, pdf.js worker, batch workers) loads when the page starts, not when the
// first file is added. Cause of the 2026-12-08 tester bug: these parts were fetched only on the first
// file, so with no network at that moment every file failed and was reported as "could not be read".

type Ingest = typeof import('../core/ingest/index.ts')
export type Engine = { ingest: Ingest; adapters: IngestAdapters }
export type EngineState = 'loading' | 'ready' | 'failed'

const WORKER_TIMEOUT_MS = 20_000

let state: EngineState = 'loading'
let pending: Promise<Engine> | null = null
const listeners = new Set<() => void>()
const idleWorkers: Worker[] = []

function setState(next: EngineState): void {
  state = next
  listeners.forEach((l) => l())
}

/** A batch worker that has answered a ping, so its script is loaded and running. */
export function spawnBatchWorker(): Promise<Worker> {
  return new Promise((resolve, reject) => {
    const w = new Worker(new URL('./batch.worker.ts', import.meta.url), { type: 'module' })
    const fail = () => {
      clearTimeout(timer)
      w.terminate()
      reject(new Error('batch worker failed to load'))
    }
    const timer = setTimeout(fail, WORKER_TIMEOUT_MS)
    w.onerror = fail
    w.onmessage = (e: MessageEvent<{ ready?: boolean }>) => {
      if (!e.data.ready) return
      clearTimeout(timer)
      w.onerror = null
      w.onmessage = null
      resolve(w)
    }
    w.postMessage({ ping: true })
  })
}

async function load(): Promise<Engine> {
  const [ingest, { makeBrowserAdapters }, pdfjs, mammoth] = await Promise.all([
    import('../core/ingest/index.ts'),
    import('./adapters.ts'),
    import('pdfjs-dist'),
    import('mammoth'),
  ])
  pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl
  const pdfWorker = new pdfjs.PDFWorker()
  const [, first] = await Promise.all([pdfWorker.promise, spawnBatchWorker()])
  idleWorkers.push(first)
  return { ingest, adapters: makeBrowserAdapters(pdfjs, mammoth.default, pdfWorker) }
}

/** Starts loading the engine (once) and resolves when every part is ready. */
export function loadEngine(): Promise<Engine> {
  if (!pending) {
    if (state === 'failed') setState('loading')
    pending = load().then(
      (engine) => {
        setState('ready')
        return engine
      },
      (err: unknown) => {
        pending = null // a later call may try again
        setState('failed')
        throw err
      },
    )
  }
  return pending
}

/** Batch workers for a run: the preloaded ones first, then new ones. Rejects if one cannot load. */
export async function takeBatchWorkers(n: number): Promise<Worker[]> {
  await loadEngine()
  const ready = idleWorkers.splice(0, n)
  try {
    const extra = await Promise.all(Array.from({ length: n - ready.length }, spawnBatchWorker))
    return [...ready, ...extra]
  } catch (err) {
    ready.forEach((w) => idleWorkers.push(w))
    setState('failed')
    throw err
  }
}

/** Gives healthy workers back after a run, so the next run needs no download. */
export function returnBatchWorkers(workers: Worker[]): void {
  workers.forEach((w) => {
    w.onmessage = null
    w.onerror = null
    idleWorkers.push(w)
  })
}

export function engineState(): EngineState {
  return state
}

export function useEngineState(): EngineState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => state,
    () => 'loading',
  )
}

/** Loads the engine once the page has loaded, so it does not compete with the first paint. */
export function preloadEngineAfterLoad(): void {
  const start = () => void loadEngine().catch(() => undefined)
  if (document.readyState === 'complete') start()
  else window.addEventListener('load', start, { once: true })
}
