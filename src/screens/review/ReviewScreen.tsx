import { useEffect, useMemo, useRef, useState } from 'react'
import { t, tf } from '../../i18n/t.ts'
import { seconds } from '../../core/timing/timing.ts'
import { StatusChip } from '../../components/StatusChip.tsx'
import type { Action } from '../../app/store.ts'
import type { AppState, Tab } from '../../app/types.ts'
import { EvidencePanel } from './EvidencePanel.tsx'
import { ExportMenu } from './ExportMenu.tsx'
import { GapsView } from './GapsView.tsx'
import { AiActView } from './AiActView.tsx'
import { AiVendorView } from './AiVendorView.tsx'
import type { RuleResult } from '../../core/rules/engine.ts'
import { EMPTY_ANSWERS, type AiAnswers } from '../../core/aiact/flags.ts'
import { filterItems, itemsFor } from './items.ts'
import { FilterBar } from './FilterBar.tsx'
import { Overview } from './Overview.tsx'
import { OpenItemsView } from './OpenItemsView.tsx'
import { AnswerChip } from '../../components/AnswerChip.tsx'
import { RulePanel } from './RulePanel.tsx'
import { ShortcutsDialog } from './ShortcutsDialog.tsx'
import { useReviewKeys } from './useReviewKeys.ts'
import { VendorAsksView } from './VendorAsksView.tsx'
import { VendorPanel } from './VendorPanel.tsx'
import { staggerStyle, useFirstShow } from '../../app/useReveal.ts'

const TABS: Record<'company' | 'client', Tab[]> = {
  company: ['questions', 'rules', 'gaps', 'open', 'ai'],
  client: ['vendor', 'rules', 'gaps', 'aivendor'],
}
/** Tabs without the item list, the overview and the progress count. */
const VIEW_TABS = ['gaps', 'open', 'ai', 'aivendor']

export function ReviewScreen({
  state,
  dispatch,
}: {
  state: AppState
  dispatch: (a: Action) => void
}) {
  const analysis = state.analysis
  const searchRef = useRef<HTMLInputElement>(null)
  const [help, setHelp] = useState(false)
  const [editRequest, setEditRequest] = useState(0)
  const [aiAnswers, setAiAnswers] = useState<AiAnswers>(EMPTY_ANSWERS)
  const [notice, setNotice] = useState('')
  const firstShow = useFirstShow()
  const [aiVendorResults, setAiVendorResults] = useState<RuleResult[] | null>(null)
  const all = useMemo(() => itemsFor(state), [state])
  const items = useMemo(
    () => filterItems(all, state.statusFilter, state.search),
    [all, state.statusFilter, state.search],
  )
  const reviewed = all.filter((i) => i.reviewed !== 'pending').length
  useReviewKeys({
    items,
    state,
    dispatch,
    focusSearch: () => searchRef.current?.focus(),
    onEdit: () => setEditRequest((n) => n + 1),
    onHelp: () => setHelp(true),
  })
  // Keep the selected row in view when it changes (keys j/k), but not for the first automatic
  // selection: on a phone the page itself scrolls, and that jumped past the summary and tabs.
  const prevSelected = useRef(state.selected)
  useEffect(() => {
    const prev = prevSelected.current
    prevSelected.current = state.selected
    if (!prev || prev === state.selected) return
    document
      .querySelector(`[data-item-id="${CSS.escape(state.selected ?? '')}"]`)
      ?.scrollIntoView({ block: 'nearest' })
  }, [state.selected])
  if (!analysis) return null
  const client = state.mode === 'client'
  const tabLabel = (tab: Tab) =>
    t(tab === 'gaps' && client ? 'review.tab.gapsClient' : `review.tab.${tab}`)

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {!VIEW_TABS.includes(state.tab) ? (
        <Overview all={all} answers={state.tab === 'questions'} />
      ) : null}
      {analysis.runMs !== undefined ? (
        <p className="px-6 pt-3 text-[13px] text-[var(--muted)]">
          {tf('run.measured', { s: seconds(analysis.runMs) })}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-3 border-b border-[var(--border)] px-6 py-3">
        <div role="tablist" aria-label={t('review.tabs.label')} className="tabs">
          {TABS[client ? 'client' : 'company'].map((tab) => (
            <button
              key={tab}
              role="tab"
              type="button"
              aria-selected={state.tab === tab}
              className="tab"
              onClick={() => dispatch({ type: 'tab', tab })}
            >
              {tabLabel(tab)}
            </button>
          ))}
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {!VIEW_TABS.includes(state.tab) ? (
            <span className="text-[14px] text-[var(--muted)]" aria-live="polite">
              {reviewed} / {all.length} {t('review.progress')}
            </span>
          ) : null}
          <ExportMenu state={state} dispatch={dispatch} onNotice={setNotice} />
        </div>
      </div>
      <p className="sr-only" role="status">
        {notice}
      </p>
      {notice ? <p className="px-6 pt-2 text-[14px] text-[var(--muted)]">{notice}</p> : null}

      {state.tab === 'aivendor' ? (
        <div className="px-6 py-6">
          <AiVendorView analysis={analysis} results={aiVendorResults} onRun={setAiVendorResults} />
        </div>
      ) : state.tab === 'ai' ? (
        <div className="px-6 py-6">
          <AiActView answers={aiAnswers} onChange={setAiAnswers} />
        </div>
      ) : state.tab === 'open' ? (
        <div className="px-6 py-6">
          <OpenItemsView analysis={analysis} />
        </div>
      ) : state.tab === 'gaps' ? (
        <div className="px-6 py-6">
          {client ? <VendorAsksView analysis={analysis} /> : <GapsView analysis={analysis} />}
        </div>
      ) : (
        <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[3fr_2fr]">
          <section
            className="flex min-h-0 flex-col border-r border-[var(--border)]"
            aria-label={tabLabel(state.tab)}
          >
            <FilterBar
              all={all}
              answers={state.tab === 'questions'}
              filter={state.statusFilter}
              search={state.search}
              searchRef={searchRef}
              dispatch={dispatch}
            />
            <ul className="min-h-0 flex-1 overflow-y-auto" aria-label={tabLabel(state.tab)}>
              {items.map((i, n) => (
                <li
                  key={i.id}
                  className={firstShow ? 'row-in' : undefined}
                  style={firstShow ? staggerStyle(n) : undefined}
                >
                  <button
                    type="button"
                    data-item-id={i.id}
                    aria-current={state.selected === i.id}
                    className="row"
                    onClick={() => dispatch({ type: 'select', id: i.id })}
                  >
                    <span className="font-mono text-[14px] text-[var(--muted)]">{i.label}</span>
                    <span className="row-text">{i.text}</span>
                    {i.answer ? (
                      <AnswerChip status={i.answer} />
                    ) : (
                      <StatusChip status={i.status} best={!!i.best} />
                    )}
                    <span
                      className="hidden max-w-[11rem] truncate text-[14px] text-[var(--muted)] xl:inline-block"
                      title={i.topic}
                    >
                      {i.topic}
                    </span>
                    <span className="text-[14px] text-[var(--muted)]">
                      {t(`review.reviewed.${i.reviewed as 'pending'}`)}
                      {i.followUp ? ' ⚑' : ''}
                    </span>
                  </button>
                </li>
              ))}
              {items.length === 0 ? (
                <li className="px-6 py-8 text-[var(--muted)]">
                  {state.tab === 'vendor' && all.length === 0
                    ? t(analysis.vendorRows.length ? 'vendor.none' : 'vendor.noAnswers')
                    : t('review.noResults')}
                </li>
              ) : null}
            </ul>
          </section>
          <section className="min-h-0 overflow-y-auto px-6 py-6" aria-label={t('evidence.quote')}>
            {state.selected && state.tab === 'questions' ? (
              <EvidencePanel
                analysis={analysis}
                qid={state.selected}
                dispatch={dispatch}
                editRequest={editRequest}
              />
            ) : null}
            {state.selected && state.tab === 'vendor' ? (
              <VendorPanel analysis={analysis} id={state.selected} dispatch={dispatch} />
            ) : null}
            {state.selected && state.tab === 'rules' ? (
              <RulePanel
                key={state.selected}
                analysis={analysis}
                id={state.selected}
                dispatch={dispatch}
              />
            ) : null}
            {!state.selected ? <p className="text-[var(--muted)]">{t('review.empty')}</p> : null}
          </section>
        </div>
      )}
      <ShortcutsDialog open={help} onClose={() => setHelp(false)} />
    </div>
  )
}
