// Text and CSV files are not always UTF-8 (P0 audit 2026-12-08): Windows Notepad saves "Unicode"
// as UTF-16, and Excel on a Ukrainian or Russian Windows saves CSV as windows-1251. Read by BOM,
// then strict UTF-8, then a legacy code page, and say when the encoding was a guess.
export type Decoded = { text: string; guessed: boolean }

function legacy(bytes: Uint8Array): string {
  // Cyrillic letters sit in 0xC0-0xFF in windows-1251; Western accents are rarer and spread out.
  let high = 0
  let cyr = 0
  for (const b of bytes) {
    if (b >= 0x80) high++
    if (b >= 0xc0) cyr++
  }
  const label = high > 0 && cyr / high > 0.7 ? 'windows-1251' : 'windows-1252'
  return new TextDecoder(label).decode(bytes)
}

export function decodeText(bytes: Uint8Array): Decoded {
  const [a, b, c] = bytes
  if (a === 0xef && b === 0xbb && c === 0xbf)
    return { text: new TextDecoder('utf-8').decode(bytes), guessed: false }
  if (a === 0xff && b === 0xfe)
    return { text: new TextDecoder('utf-16le').decode(bytes), guessed: false }
  if (a === 0xfe && b === 0xff)
    return { text: new TextDecoder('utf-16be').decode(bytes), guessed: false }
  try {
    return { text: new TextDecoder('utf-8', { fatal: true }).decode(bytes), guessed: false }
  } catch {
    return { text: legacy(bytes), guessed: true }
  }
}
