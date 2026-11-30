import { AUTHOR } from '../app/config.ts'
import { copyLabel, useCopy } from '../app/useCopy.ts'
import { t } from '../i18n/t.ts'

// The address as plain text with a copy button: mailto: links do nothing where no mail app is set up.
export function EmailLine() {
  const [copied, copy] = useCopy()
  if (!AUTHOR.email) return null
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px]">
      <span className="text-[var(--muted)]">{t('contact.emailLabel')}</span>
      <span className="font-medium select-all">{AUTHOR.email}</span>
      <button type="button" className="btn-link" onClick={() => copy(AUTHOR.email)}>
        {copyLabel(copied, t('contact.copy'), t('contact.copied'))}
      </button>
      <span role="status" className="sr-only">
        {copyLabel(copied, '', t('contact.copied'))}
      </span>
    </p>
  )
}
