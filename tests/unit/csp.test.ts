import { describe, expect, it } from 'vitest'
import { buildCsp } from '../../src/app/csp.ts'

describe('buildCsp', () => {
  it('with AI drafting off (default), allows network calls to this origin only', () => {
    expect(buildCsp(false)).toContain("connect-src 'self';")
    expect(buildCsp(false)).not.toContain('anthropic')
  })

  it('with AI drafting on, also allows the AI provider', () => {
    expect(buildCsp(true)).toContain("connect-src 'self' https://api.anthropic.com")
  })

  it('blocks third-party scripts, fonts and objects', () => {
    const csp = buildCsp(false)
    expect(csp).toContain("script-src 'self'")
    expect(csp).toContain("font-src 'self'")
    expect(csp).toContain("object-src 'none'")
    expect(csp).not.toMatch(/unsafe-inline|unsafe-eval|\*/)
  })
})
