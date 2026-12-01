import { useEffect, useId, useRef, useState } from 'react'
import { t, tf } from '../i18n/t.ts'
import { RULE_COUNTS } from '../data/load.ts'
import webm from '../assets/hero/hero-loop.webm'
import mp4 from '../assets/hero/hero-loop.mp4'
import poster from '../assets/hero/hero-poster.webp'

// Hero loop (owner's conversion pass): a muted recording of the real app on the synthetic sample,
// made by scripts/record-hero.ts. It plays only when the visitor has not asked for reduced motion,
// can always be paused, and has a visible caption as its text alternative. The poster is also a
// plain image under the video, so a phone that blocks autoplay still shows the app, not a white box.
const reduced = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function HeroLoop() {
  const video = useRef<HTMLVideoElement>(null)
  const caption = useId()
  const [playing, setPlaying] = useState(false)
  // Once a frame has played, keep the video on top so pausing does not jump back to the poster.
  const [started, setStarted] = useState(false)

  useEffect(() => {
    const v = video.current
    if (!v || reduced()) return
    v.play().then(
      () => setPlaying(true),
      () => setPlaying(false),
    )
  }, [])

  const toggle = () => {
    const v = video.current
    if (!v) return
    if (v.paused) {
      v.play().then(
        () => setPlaying(true),
        () => setPlaying(false),
      )
    } else {
      v.pause()
      setPlaying(false)
    }
  }

  return (
    <figure className="hero-loop enter-2 flex flex-col gap-3">
      <div className="hero-loop-frame">
        <img src={poster} alt="" width={1120} height={780} decoding="async" />
        <video
          className={started ? 'is-playing' : undefined}
          onPlaying={() => setStarted(true)}
          ref={video}
          muted
          loop
          playsInline
          preload="none"
          poster={poster}
          width={1120}
          height={780}
          aria-describedby={caption}
          data-testid="hero-loop"
        >
          <source src={webm} type="video/webm" />
          <source src={mp4} type="video/mp4" />
        </video>
      </div>
      <div className="flex items-start justify-between gap-4">
        <figcaption id={caption} className="text-[14px] text-[var(--muted)]">
          {tf('hero.loop.caption', RULE_COUNTS)}
        </figcaption>
        <button type="button" className="btn-link flex-none text-[14px]" onClick={toggle}>
          {playing ? t('hero.loop.pause') : t('hero.loop.play')}
        </button>
      </div>
    </figure>
  )
}
