import { useRef, useState } from 'react'
import { MAX_FILES, runBatch, type BatchRun, type FileProgress } from '../../app/batchRun.ts'
import type { BatchRow } from '../../core/batch/batch.ts'
import { useEngineState } from '../../app/engine.ts'
import { EngineStatus } from '../../components/EngineStatus.tsx'
import { Icon } from '../../components/Icon.tsx'
import { t, tf, type MessageKey } from '../../i18n/t.ts'
import { BatchResults } from './BatchResults.tsx'

// Batch mode (SPRINT3 task 2): add up to 50 DPAs, check them in a worker pool, see one table.
export function BatchScreen({ onBack }: { onBack: () => void }) {
  const [files, setFiles] = useState<File[]>([])
  const [tooMany, setTooMany] = useState(false)
  const [progress, setProgress] = useState<Record<number, FileProgress>>({})
  const [result, setResult] = useState<{ rows: BatchRow[]; ms: number } | null>(null)
  const [over, setOver] = useState(false)
  const [running, setRunning] = useState(false)
  const run = useRef<BatchRun | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const engine = useEngineState()

  const add = (list: FileList | null) => {
    if (!list) return
    const all = [...files, ...Array.from(list)]
    setTooMany(all.length > MAX_FILES)
    setFiles(all.slice(0, MAX_FILES))
    setResult(null)
    setProgress({})
  }
  const start = () => {
    setProgress({})
    setResult(null)
    const r = runBatch(files, (i, p) => setProgress((prev) => ({ ...prev, [i]: p })))
    run.current = r
    setRunning(true)
    void r.done.then((res) => {
      setResult(res)
      setRunning(false)
    })
  }
  const finished = Object.values(progress).filter((p) =>
    ['done', 'error', 'stopped'].includes(p.phase),
  ).length

  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-6 px-6 py-12">
      <div className="flex max-w-[640px] flex-col gap-2">
        <h1 className="page-title">{t('batch.title')}</h1>
        <p className="text-[var(--muted)]">{t('batch.intro')}</p>
      </div>
      <div
        className={`flex flex-wrap items-center gap-3 rounded-[10px] border border-dashed p-6 ${over ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-[var(--border-strong)] bg-[var(--surface)]'}`}
        onDragOver={(e) => {
          e.preventDefault()
          setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setOver(false)
          add(e.dataTransfer.files)
        }}
      >
        <Icon name="upload" />
        <span>{t('batch.drop')}</span>
        <button
          type="button"
          className="btn-secondary"
          disabled={running}
          onClick={() => input.current?.click()}
        >
          {t('batch.choose')}
        </button>
        <input
          ref={input}
          type="file"
          multiple
          accept=".pdf,.docx,.txt,.md"
          className="sr-only"
          aria-label={t('batch.choose')}
          onChange={(e) => {
            add(e.target.files)
            e.target.value = ''
          }}
        />
        {tooMany ? (
          <p role="alert" className="w-full text-[14px] text-[var(--partial-fg)]">
            {t('batch.tooMany')}
          </p>
        ) : null}
      </div>
      {files.length > 0 ? (
        <section aria-labelledby="batch-files" className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h2 id="batch-files" className="ui-title text-[18px] font-semibold">
              {t('batch.files')} ({files.length})
            </h2>
            {running ? (
              <>
                <span role="status" className="text-[14px] text-[var(--muted)]">
                  {tf('batch.progress', { done: String(finished), total: String(files.length) })}
                </span>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => run.current?.cancel()}
                >
                  {t('batch.cancel')}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="btn-primary"
                  disabled={engine !== 'ready'}
                  onClick={start}
                >
                  {tf('batch.run', { n: String(files.length) })}
                </button>
                <EngineStatus />
                <button
                  type="button"
                  className="btn-link"
                  onClick={() => {
                    setFiles([])
                    setProgress({})
                    setResult(null)
                    setTooMany(false)
                    run.current = null
                  }}
                >
                  {t('batch.clear')}
                </button>
                <button type="button" className="btn-link" onClick={onBack}>
                  {t('upload.back')}
                </button>
              </>
            )}
          </div>
          <ol className="grid gap-x-6 gap-y-1 text-[14px] sm:grid-cols-2 lg:grid-cols-3">
            {files.map((f, i) => {
              const p = progress[i]
              const phase = p?.phase ?? 'waiting'
              return (
                <li key={`${f.name}-${i}`} className="flex min-w-0 items-baseline gap-2">
                  <span className="truncate" title={f.name}>
                    {f.name}
                  </span>
                  <span
                    className={`shrink-0 ${phase === 'error' ? 'text-[var(--conflict-fg)]' : 'text-[var(--muted)]'}`}
                  >
                    {t(
                      p?.error === 'engine'
                        ? 'batch.phase.engine'
                        : (`batch.phase.${phase}` as MessageKey),
                    )}
                  </span>
                </li>
              )
            })}
          </ol>
        </section>
      ) : null}
      {result ? <BatchResults rows={result.rows} ms={result.ms} /> : null}
    </div>
  )
}
