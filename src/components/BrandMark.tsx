// The logo (owner's brand pass 2026-12-01): a page with a folded corner and one highlighted line,
// "the highlighted quote". Drawn on a 24 px grid with 2 px strokes so it still reads at 16 px.
// One drawing for the site (theme tokens), the favicon, the reports and the carousels (fixed colours).
export const MARK = {
  page: 'M5 2.5h9.5l4.5 4.5v14.5H5z',
  marker: { x: 6.5, y: 10.75, width: 12, height: 5, rx: 1.5 },
  ink: 'M14.5 2.5V7H19M8.5 7.75h3M8.5 18.25h5',
  line: 'M8.5 13.25h7',
} as const

export type MarkColours = { ink: string; marker: string; paper: string }
export const MARK_LIGHT: MarkColours = { ink: '#1e3a8a', marker: '#ffe066', paper: '#fffdf8' }
export const MARK_DARK: MarkColours = { ink: '#9fb5ef', marker: '#e6c200', paper: '#1c1d21' }

/** The logo as an SVG string with fixed colours, for files that load no stylesheet. */
export function markSvg(c: MarkColours, size = 24): string {
  const m = MARK.marker
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="${MARK.page}" fill="${c.paper}" stroke="${c.ink}" stroke-width="2" stroke-linejoin="round"/><rect x="${m.x}" y="${m.y}" width="${m.width}" height="${m.height}" rx="${m.rx}" fill="${c.marker}"/><path d="${MARK.ink}" fill="none" stroke="${c.ink}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="${MARK.line}" fill="none" stroke="${c.ink}" stroke-width="1.75" stroke-linecap="round"/></svg>`
}

export function BrandMark({ size = 24 }: { size?: number }) {
  return (
    <svg
      className="brand-mark"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <path d={MARK.page} className="bm-page" strokeWidth={2} strokeLinejoin="round" />
      <rect {...MARK.marker} className="bm-marker" />
      <path
        d={MARK.ink}
        className="bm-ink"
        fill="none"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d={MARK.line} className="bm-ink" fill="none" strokeWidth={1.75} strokeLinecap="round" />
    </svg>
  )
}
