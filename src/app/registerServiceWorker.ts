// Registers the offline copy (src/core/offline/serviceWorker.ts) after the page has loaded, so it
// does not slow the first view. Production builds only: the dev server has no sw.js.
export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  const register = () =>
    void navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL })
      .catch(() => undefined) // without it the tool still works online
  if (document.readyState === 'complete') register()
  else window.addEventListener('load', register, { once: true })
}
