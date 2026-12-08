import { useMemo } from 'react'
import { openItemsFor } from '../../app/answerStatus.ts'
import { download } from '../../app/files.ts'
import { copyLabel, useCopy } from '../../app/useCopy.ts'
import type { Analysis } from '../../app/types.ts'
import { AnswerChip } from '../../components/AnswerChip.tsx'
import { groupOpenItems, openItemsCsv, openItemsText } from '../../core/qa/openItems.ts'
import { t, tf } from '../../i18n/t.ts'

// Feature C (brief 2026-12-08): Missing and Needs owner items by owner, to send to colleagues.
export function OpenItemsView({ analysis }: { analysis: Analysis }) {
  const items = useMemo(() => openItemsFor(analysis), [analysis])
  const [copied, copy] = useCopy()
  if (items.length === 0) return <p className="text-[var(--muted)]">{t('open.none')}</p>
  const day = new Date().toISOString().slice(0, 10)
  return (
    <div className="flex flex-col gap-6">
      <p className="max-w-[70ch]">{t('open.intro')}</p>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[14px] text-[var(--muted)]">
          {tf('open.count', { n: String(items.length) })}
        </span>
        <button type="button" className="btn-secondary" onClick={() => copy(openItemsText(items))}>
          {copyLabel(copied, t('open.copy'), t('action.copied'))}
        </button>
        <button
          type="button"
          className="btn-secondary"
          onClick={() =>
            // A byte order mark so Excel reads the file as UTF-8.
            download(
              `open-items-${day}.csv`,
              `\uFEFF${openItemsCsv(items)}`,
              'text/csv;charset=utf-8',
            )
          }
        >
          {t('open.csv')}
        </button>
      </div>
      {groupOpenItems(items).map(({ group, items: list }) => (
        <section key={group}>
          <h2 className="ui-title text-[18px] font-semibold">
            {group} <span className="tabular-nums text-[var(--muted)]">({list.length})</span>
          </h2>
          <ul className="mt-2 flex flex-col gap-3">
            {list.map((i) => (
              <li key={i.qid} className="flex flex-col gap-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[14px] text-[var(--muted)]">{i.qid}</span>
                  <AnswerChip status={i.status} />
                  {i.owner !== group ? <span className="text-[14px]">{i.owner}</span> : null}
                </span>
                <span className="row-text">{i.question}</span>
                <span className="text-[14px] text-[var(--muted)]">{i.need}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
