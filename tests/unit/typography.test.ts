import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { REPORT_FONT_FILES, REPORT_FONTS } from '../../src/app/report.ts'
import { sampleReport } from '../../src/app/sampleReport.ts'

// Typography pass 2026-12-04: one type system on every page, sample reports included.
const tokens = readFileSync('src/styles/tokens.css', 'utf8')
const typo = readFileSync('src/styles/typography.css', 'utf8')
const read = (p: string) => readFileSync(p, 'utf8')

describe('one type system', () => {
  it('uses the three self-hosted families, with IBM Plex Mono as the only mono', () => {
    expect(tokens).toMatch(/--font-serif: 'Source Serif 4'/)
    expect(tokens).toMatch(/--font-sans:\s+Inter,/)
    expect(tokens).toMatch(/--font-mono: 'IBM Plex Mono'/)
    expect(tokens).toContain('--font-cite: var(--font-mono)')
  })

  it('sets every h1 and h2 in the serif, in the base layer so components can still size them', () => {
    expect(typo).toMatch(/@layer base \{\s+:where\(h1, h2\) \{\s+font-family: var\(--font-serif\)/)
  })

  it('static page titles and app titles share one class, not hand-set sizes', () => {
    expect(read('src/pages/Layout.tsx')).toContain('<h1 className="page-title">')
    expect(read('src/screens/UploadScreen.tsx')).toContain('className="page-title')
    expect(read('src/screens/batch/BatchScreen.tsx')).toContain('className="page-title')
  })

  it('reports use the same families; only the served sample loads fonts, from the same site', () => {
    expect(Object.values(REPORT_FONTS).join()).toMatch(/Source Serif 4.*Inter.*IBM Plex Mono/)
    for (const f of REPORT_FONT_FILES) expect(existsSync(`src/assets/fonts/${f}`)).toBe(true)
    const served = sampleReport(
      read('eval/packs/pack-d/docs/dpa.md'),
      read('eval/packs/pack-d/answers.csv'),
    )
    expect(served).toContain("default-src 'none'; style-src 'unsafe-inline'; font-src 'self'")
    expect(served).toContain("url('../fonts/inter-latin-wght-normal.woff2')")
    expect(served).not.toMatch(/url\('(https?:)?\/\//)
    // A downloaded copy loads nothing at all.
    const download = read('content/sample-dpa-review/download.html')
    expect(download).not.toContain('@font-face')
    expect(download).not.toContain('font-src')
  })
})
