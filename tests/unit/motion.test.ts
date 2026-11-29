import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// Owner's design motion task: purposeful motion only, and no animation or transition runs longer than
// 400 ms (NN/g: 100 to 400 ms). No looping animation, no parallax, no 3D.
const MAX_MS = 400

function files(dir: string, ext: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name)
    return e.isDirectory() ? files(p, ext) : p.endsWith(ext) ? [p] : []
  })
}

const css = files('src', '.css').map((f) => [f, readFileSync(f, 'utf8')] as const)
const tokens = Object.fromEntries(
  css.flatMap(([, text]) =>
    [...text.matchAll(/(--[\w-]+):\s*([\d.]+m?s)\s*;/g)].map((m) => [m[1], m[2]]),
  ),
)

function toMs(v: string): number {
  const m = /^([\d.]+)(ms|s)$/.exec(v)
  if (!m) return NaN
  return Number(m[1]) * (m[2] === 's' ? 1000 : 1)
}

// The duration of each comma-separated part of an animation or transition value: its first time.
function durations(value: string): number[] {
  const resolved = value.replace(/var\((--[\w-]+)\)/g, (_m, name: string) => tokens[name] ?? '?')
  return resolved.split(',').flatMap((part) => {
    if (part.includes('calc(')) part = part.replace(/calc\([^)]*\)/g, '')
    const first = /(?:^|\s)([\d.]+m?s)(?=\s|$)/.exec(part.trim())
    return first ? [toMs(first[1] ?? '')] : []
  })
}

const decls = css.flatMap(([file, text]) =>
  [
    ...text
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .matchAll(/(animation|transition)(?:-duration)?\s*:\s*([^;]+);/g),
  ].map((m) => ({ file, prop: m[1] ?? '', value: (m[2] ?? '').trim() })),
)

describe('motion', () => {
  it('reads the motion tokens', () => {
    expect(toMs(tokens['--dur-slow'] ?? '')).toBe(MAX_MS)
    expect(decls.length).toBeGreaterThan(10)
  })

  it(`no animation or transition in the CSS runs longer than ${MAX_MS} ms`, () => {
    const long = decls.flatMap((d) =>
      d.value === 'none' || d.value.startsWith('none ')
        ? []
        : durations(d.value)
            .filter((ms) => !(ms <= MAX_MS))
            .map((ms) => `${d.file}: ${d.prop}: ${d.value} (${ms} ms)`),
    )
    expect(long).toEqual([])
  })

  it('nothing loops, and there is no parallax or 3D', () => {
    const bad = css.flatMap(([file, text]) =>
      [/\binfinite\b/, /background-attachment:\s*fixed/, /perspective/, /3d\(/, /rotate[XY]\(/]
        .filter((re) => re.test(text))
        .map((re) => `${file}: ${re.source}`),
    )
    expect(bad).toEqual([])
  })

  it('components use no Tailwind animation utilities or long durations', () => {
    const bad = files('src', '.tsx').flatMap((f) => {
      const text = readFileSync(f, 'utf8')
      const hits = [
        ...text.matchAll(/\banimate-(?:spin|ping|pulse|bounce)\b/g),
        ...[...text.matchAll(/\bduration-(\d+)\b/g)].filter((m) => Number(m[1]) > MAX_MS),
      ]
      return hits.map((m) => `${f}: ${m[0]}`)
    })
    expect(bad).toEqual([])
  })

  it('the duration parser catches a long value', () => {
    expect(durations('enter 700ms ease 60ms both')).toEqual([700])
    expect(durations('opacity 250ms ease, transform 1.2s ease')).toEqual([250, 1200])
    expect(durations('marker-sweep var(--dur-slow) var(--ease) 150ms both')).toEqual([400])
  })
})
