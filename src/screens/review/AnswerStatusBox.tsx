import type { AnswerVerdict } from '../../core/qa/status.ts'
import { placeholder } from '../../core/qa/status.ts'
import { t, tf } from '../../i18n/t.ts'

// Feature A (brief 2026-12-08): what the answer rests on. Supported shows the verified quote and
// its file; Missing and Needs owner show a placeholder instead of an answer, and who can give it.
export function AnswerStatusBox({ verdict: v }: { verdict: AnswerVerdict }) {
  return (
    <section
      aria-label={t('answer.title')}
      className="flex flex-col gap-2 rounded-[10px] border border-[var(--border)] bg-[var(--surface-2)] p-3 text-[14px]"
    >
      <p className="font-semibold">
        {t('answer.title')}: {t(`answer.${v.status}`)}
      </p>
      {v.status === 'supported' && v.quote ? (
        <>
          <p>{tf('answer.supportedFrom', { file: v.quote.docName, page: String(v.quote.page) })}</p>
          <blockquote
            className="border-l-2 border-[var(--found-fg)] pl-3"
            data-testid="answer-quote"
          >
            {v.quote.quote}
          </blockquote>
          <p className="text-[var(--muted)]">{t('answer.supportedCheck')}</p>
        </>
      ) : (
        <>
          {v.note ? <p className="font-medium">{v.note}</p> : null}
          <p>{v.status === 'owner' ? t('answer.ownerHelp') : t('answer.missingHelp')}</p>
          <p data-testid="answer-owner">
            {v.status === 'owner' ? `${t('answer.owner')}:` : t('answer.owner.label')}{' '}
            <span className="font-medium">{v.owner}</span>
          </p>
          <p className="text-[var(--muted)]">{t('answer.placeholder')}</p>
          <p className="font-mono" data-testid="answer-placeholder">
            {placeholder(v)}
          </p>
        </>
      )}
    </section>
  )
}
