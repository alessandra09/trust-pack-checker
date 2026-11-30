import { afterEach, describe, expect, it, vi } from 'vitest'
import { copyText } from '../../src/app/clipboard.ts'

// Bug fix: copy buttons showed "Copied" even when the browser refused the copy.
describe('copyText', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('reports success only when the browser confirms', async () => {
    const writeText = vi.fn(() => Promise.resolve())
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    expect(await copyText('a')).toBe(true)
    expect(writeText).toHaveBeenCalledWith('a')
  })

  it('reports failure when the clipboard rejects', async () => {
    vi.stubGlobal('navigator', {
      clipboard: { writeText: () => Promise.reject(new Error('denied')) },
    })
    expect(await copyText('a')).toBe(false)
  })

  it('reports failure when there is no clipboard (plain http)', async () => {
    vi.stubGlobal('navigator', {})
    expect(await copyText('a')).toBe(false)
  })
})
