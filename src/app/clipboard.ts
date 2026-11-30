/**
 * Copies text and reports whether it worked. The Clipboard API is missing on
 * plain http and can reject (permission, focus), so callers must not show
 * "Copied" unless this resolves to true.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (!navigator.clipboard) return false
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

export type CopyState = 'idle' | 'copied' | 'failed'
