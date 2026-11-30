import { useEffect, useState, type CSSProperties, type RefObject } from 'react'

// Landing motion (owner's design motion task): marks `.reveal` sections and the `[data-sweep]` quote
// card with `.is-visible` the first time they scroll into view, once each. Nothing is hidden unless
// this runs: the root only gets `.motion-armed` when the reader has not asked for reduced motion and
// the browser has IntersectionObserver.
export function useReveal(root: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const el = root.current
    if (!el) return
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce || typeof IntersectionObserver === 'undefined') return
    const targets = el.querySelectorAll<HTMLElement>('.reveal, [data-sweep]')
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue
          e.target.classList.add('is-visible')
          io.unobserve(e.target)
        }
      },
      { rootMargin: '0px 0px -10% 0px' },
    )
    el.classList.add('motion-armed')
    targets.forEach((t) => io.observe(t))
    return () => {
      io.disconnect()
      el.classList.remove('motion-armed')
    }
  }, [root])
}

// Results: true for the first moments after the list mounts, so rows arrive one by one only on first
// show and not again on every filter change.
export function useFirstShow(ms = 1000): boolean {
  const [first, setFirst] = useState(true)
  useEffect(() => {
    const id = setTimeout(() => setFirst(false), ms)
    return () => clearTimeout(id)
  }, [ms])
  return first
}

// The stagger index for row `i`, capped so a long list never waits more than STAGGER_CAP steps.
export const STAGGER_CAP = 6
export function staggerStyle(i: number): CSSProperties {
  return { '--i': Math.min(i, STAGGER_CAP) } as CSSProperties
}

/**
 * Sticky call to action (redesign 2026-11-30): while the hero buttons are off screen, the root
 * element gets `data-cta="on"` and the header shows its "Free review" button. Removed on unmount.
 */
export function useHeaderCta(target: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const el = target.current
    const html = document.documentElement
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => {
      if (e) html.dataset.cta = e.isIntersecting || e.boundingClientRect.top > 0 ? 'off' : 'on'
    })
    io.observe(el)
    return () => {
      io.disconnect()
      delete html.dataset.cta
    }
  }, [target])
}
