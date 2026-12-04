import { useEffect, useReducer, useState } from 'react'
import { BrandMark } from '../components/BrandMark.tsx'
import { detectTable } from '../core/qa/detect.ts'
import type { Doc } from '../core/types.ts'
import { t } from '../i18n/t.ts'
import { ModeScreen } from '../screens/ModeScreen.tsx'
import { UploadScreen } from '../screens/UploadScreen.tsx'
import { ReviewScreen } from '../screens/review/ReviewScreen.tsx'
import { analyzeCompany } from './analyze.ts'
import { analyzeClient } from './analyzeClient.ts'
import { sampleFiles, vendorSampleFiles } from './sample.ts'
import { initialState, reducer } from './store.ts'
import { useAiRun } from './useAiRun.ts'
import { useApiKey } from './useApiKey.ts'
import { AiPanel } from '../components/AiPanel.tsx'
import { BatchScreen } from '../screens/batch/BatchScreen.tsx'
import { AUTHOR } from './config.ts'
import { timed } from '../core/timing/timing.ts'
import { RunProgress } from '../components/RunProgress.tsx'
import { ConsentDialog } from '../components/ConsentDialog.tsx'
import { Icon } from '../components/Icon.tsx'
import { SiteFooterLinks } from '../pages/Layout.tsx'
import { href, PAGE_PATH, SAMPLE_REPORT_PATH } from '../pages/paths.ts'
import { DOC_SLOTS, type AppState, type Mode } from './types.ts'

// Client mode makes no model calls: every check is code (SPEC 9.3).
function clientAnalysis(files: AppState['files'], mapping: AppState['mapping']) {
  const dpa = files.dpa?.doc
  if (!dpa) return null
  return analyzeClient({
    dpa,
    table: files.questionnaire?.table ?? null,
    mapping,
    answersName: files.questionnaire?.name ?? 'Vendor answers',
  })
}

type Theme = 'system' | 'light' | 'dark'

function useTheme(): [boolean, () => void] {
  const [theme, setTheme] = useState<Theme>(
    () => (localStorage.getItem('theme') as Theme | null) ?? 'system',
  )
  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    root.classList.toggle('light', theme === 'light')
    if (theme === 'system') localStorage.removeItem('theme')
    else localStorage.setItem('theme', theme)
  }, [theme])
  const prefersDark =
    typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches
  const isDark = theme === 'dark' || (theme === 'system' && prefersDark)
  return [isDark, () => setTheme(isDark ? 'light' : 'dark')]
}

export function App() {
  const [state, dispatch] = useReducer(reducer, initialState)
  const [running, setRunning] = useState(false)
  const [isDark, toggleTheme] = useTheme()
  // Old hash links (#/privacy) from v1.3 now go to the static pages.
  useEffect(() => {
    const m = /^#\/(privacy|terms|contact)$/.exec(location.hash)
    if (m) location.replace(href(m[1] === 'contact' ? 'about/' : `${m[1]}/`))
  }, [])
  const apiKey = useApiKey()
  const ai = useAiRun(apiKey.key, (analysis) => {
    dispatch({ type: 'analysis', analysis })
    setRunning(false)
  })

  const run = () => {
    setRunning(true)
    // Let the busy state paint before the synchronous analysis runs.
    setTimeout(() => {
      const t0 = performance.now()
      const docs = DOC_SLOTS.flatMap((s) =>
        state.files[s.id]?.doc ? [state.files[s.id]?.doc as Doc] : [],
      )
      const table = state.files.questionnaire?.table ?? null
      const mapping = state.mapping ?? (table ? detectTable(table) : null)
      dispatch({ type: 'mapping', mapping })
      if (state.mode === 'client') {
        const analysis = clientAnalysis(state.files, mapping)
        if (analysis)
          dispatch({ type: 'analysis', analysis: { ...analysis, runMs: performance.now() - t0 } })
        setRunning(false)
        return
      }
      const noAi = analyzeCompany({ docs, table, mapping })
      ai.start({ ...noAi, runMs: performance.now() - t0 }, docs)
    }, 0)
  }

  const sample = (mode: Mode) => {
    const files = mode === 'client' ? vendorSampleFiles() : sampleFiles()
    const table = files.questionnaire?.table ?? null
    const mapping = table ? detectTable(table) : null
    const docs = DOC_SLOTS.flatMap((s) => (files[s.id]?.doc ? [files[s.id]?.doc as Doc] : []))
    const { result: analysis, ms } = timed(() =>
      mode === 'client' ? clientAnalysis(files, mapping) : analyzeCompany({ docs, table, mapping }),
    )
    if (analysis)
      dispatch({ type: 'sample', mode, files, mapping, analysis: { ...analysis, runMs: ms } })
  }

  return (
    <div className={`flex min-h-screen flex-col ${state.step === 'mode' ? '' : 'md:h-screen'}`}>
      <a href="#main" className="skip-link">
        {t('nav.skip')}
      </a>
      <header className="app-header flex items-center gap-3 px-4 py-3 min-[420px]:gap-4 min-[420px]:px-6">
        <span className="flex min-w-0 items-center gap-2.5 text-[15px] font-semibold tracking-tight whitespace-nowrap min-[420px]:text-[16px]">
          <BrandMark size={28} />
          {t('app.name')}
        </span>
        <div className="ml-auto flex items-center gap-2 sm:gap-4">
          {state.step === 'mode' ? (
            <nav
              aria-label={t('nav.site')}
              className="hidden items-center gap-5 text-[14px] sm:flex"
            >
              <a href="#how-it-was-tested" className="text-[var(--muted)] hover:text-[var(--text)]">
                {t('nav.howTested')}
              </a>
              <a
                href={href(SAMPLE_REPORT_PATH)}
                className="text-[var(--muted)] hover:text-[var(--text)]"
              >
                {t('nav.sample')}
              </a>
              {AUTHOR.email ? (
                <a
                  href={`mailto:${AUTHOR.email}`}
                  className="text-[var(--muted)] hover:text-[var(--text)]"
                >
                  {t('nav.email')}
                </a>
              ) : null}
            </nav>
          ) : null}
          {state.step === 'mode' && AUTHOR.email ? (
            <a href={AUTHOR.pilotForm || href(PAGE_PATH.pilot)} className="btn-primary header-cta">
              {t('header.cta')}
            </a>
          ) : null}
          {state.step !== 'mode' ? (
            <button
              type="button"
              className="btn-link whitespace-nowrap"
              onClick={() => dispatch({ type: 'reset' })}
            >
              {t('nav.startOver')}
            </button>
          ) : null}
          <button
            type="button"
            className="btn-secondary btn-icon"
            onClick={toggleTheme}
            aria-label={t('theme.toggle')}
          >
            <Icon name={isDark ? 'sun' : 'moon'} size={18} />
          </button>
        </div>
      </header>
      {state.step !== 'mode' ? (
        <p className="border-b border-[var(--border)] px-6 py-1.5 text-center text-[13px] text-[var(--muted)] md:hidden">
          {t('mobile.notice')}
        </p>
      ) : null}
      <main
        id="main"
        className={`flex min-h-0 flex-1 flex-col ${state.step === 'mode' ? '' : 'md:overflow-y-auto'}`}
      >
        {state.step === 'mode' ? (
          <ModeScreen
            onMode={(mode) => dispatch({ type: 'start', mode })}
            onSample={sample}
            onBatch={() => dispatch({ type: 'batch' })}
          />
        ) : null}
        {state.step === 'upload' ? (
          <UploadScreen
            state={state}
            dispatch={dispatch}
            onRun={run}
            running={running}
            aiPanel={
              state.mode === 'client' ? null : (
                <AiPanel
                  enabled={ai.enabled}
                  onEnabled={ai.setEnabled}
                  apiKey={apiKey.key}
                  onKey={apiKey.setKey}
                  remember={apiKey.remember}
                  onRemember={apiKey.setRemember}
                />
              )
            }
            progress={
              running || ai.progress ? (
                <RunProgress ai={ai.progress ?? null} onStop={ai.stop} />
              ) : null
            }
          />
        ) : null}
        {state.step === 'review' && ai.notice ? (
          <p role="alert" className="border-b border-[var(--border)] px-6 py-2 text-[14px]">
            {t(ai.notice === 'authError' ? 'ai.authError' : 'ai.failed')}
          </p>
        ) : null}
        {state.step === 'batch' ? <BatchScreen onBack={() => dispatch({ type: 'reset' })} /> : null}
        {state.step === 'review' ? <ReviewScreen state={state} dispatch={dispatch} /> : null}
        {ai.pending ? (
          <ConsentDialog estimate={ai.pending.estimate} onSend={ai.accept} onNoAi={ai.decline} />
        ) : null}
      </main>
      <footer className="flex flex-wrap gap-x-6 gap-y-0.5 border-t border-[var(--border)] bg-[var(--bg)] px-6 py-1.5 text-[13px] text-[var(--muted)]">
        <span>{t('footer.disclaimer')}</span>
        <span>{t('footer.rulesNotReviewed')}</span>
        <span title={t('notChecked.body')}>
          {t('notChecked.title')}: {t('notChecked.body')}
        </span>
        <SiteFooterLinks />
      </footer>
    </div>
  )
}
