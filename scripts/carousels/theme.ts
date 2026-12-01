// Carousel colours: the site's brand palette (owner's brand pass 2026-12-01, src/styles/tokens.css):
// ink blue, marker yellow, paper cream, graphite text. Flat colours, no gradients.
export const THEMES = {
  light: {
    bg: '#faf8f3',
    surface: '#fffdf8',
    text: '#1b1a17',
    muted: '#5a564d',
    accent: '#1e3a8a',
    soft: '#e6ebf6',
    border: '#e6e1d5',
    marker: 'rgb(255 224 102 / 0.7)',
  },
  dark: {
    bg: '#131417',
    surface: '#1c1d21',
    text: '#edebe6',
    muted: '#a8a59d',
    accent: '#9fb5ef',
    soft: '#1d2642',
    border: '#3c3f47',
    marker: 'rgb(230 194 0 / 0.45)',
  },
}
export type Theme = (typeof THEMES)['light']

const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrast(a: string, b: string): number {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p) as [number, number]
  return (x + 0.05) / (y + 0.05)
}

/** Every text colour on every background it is used on must reach 4.5:1 (WCAG AA). */
export function contrastProblems(): string[] {
  return Object.entries(THEMES).flatMap(([name, t]) =>
    (
      [
        [t.text, t.bg],
        [t.text, t.surface],
        [t.muted, t.bg],
        [t.muted, t.surface],
        [t.accent, t.bg],
        [t.accent, t.soft],
      ] as const
    ).flatMap(([fg, bg]) =>
      contrast(fg, bg) < 4.5 ? [`${name}: ${fg} on ${bg} is ${contrast(fg, bg).toFixed(2)}`] : [],
    ),
  )
}
