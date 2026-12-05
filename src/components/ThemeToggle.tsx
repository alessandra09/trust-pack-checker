import { t } from '../i18n/t.ts'
import { Icon } from './Icon.tsx'

// One theme button for the app and the static pages (design pass 2026-12-05). Both icons are in
// the markup and CSS shows the right one (typography.css), so the prerendered page and the
// hydrated page match whatever the reader's theme is. The choice is read at click time.
function toggle() {
  const root = document.documentElement
  const dark = root.classList.contains('dark')
    ? true
    : root.classList.contains('light')
      ? false
      : matchMedia('(prefers-color-scheme: dark)').matches
  root.classList.toggle('dark', !dark)
  root.classList.toggle('light', dark)
  localStorage.setItem('theme', dark ? 'light' : 'dark')
}

export function ThemeToggle() {
  return (
    <button
      type="button"
      className="btn-secondary btn-icon theme-toggle"
      onClick={toggle}
      aria-label={t('theme.toggle')}
    >
      <span className="theme-icon-moon">
        <Icon name="moon" size={18} />
      </span>
      <span className="theme-icon-sun">
        <Icon name="sun" size={18} />
      </span>
    </button>
  )
}
