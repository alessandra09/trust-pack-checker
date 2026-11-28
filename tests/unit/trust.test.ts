import { describe, expect, it } from 'vitest'
import { onWeb } from '../../src/data/load.ts'
import { onWebFileSchema } from '../../src/data/schemas.ts'
import en from '../../src/i18n/en.json'

// SPRINT3 task 4: no invented quotes; a quote needs a name, role and permission date.
describe('trust blocks', () => {
  it('ships with no quotes until a real one with permission exists', () => {
    expect(onWeb.quotes).toEqual([])
  })

  it('rejects a quote without a permission date', () => {
    const bad = {
      owner: 'x',
      note: 'x',
      quotes: [{ quote: 'Great tool, really', name: 'A', role: 'B' }],
    }
    expect(onWebFileSchema.safeParse(bad).success).toBe(false)
  })

  it('states the costs plainly and makes no claim of time saved', () => {
    expect(en['costs.tool']).toMatch(/^The tool is free\./)
    expect(Object.values(en).join(' ')).not.toMatch(
      /saves time|saves? (you )?(up to )?\d+|hours saved|time saved/i,
    )
  })
})
