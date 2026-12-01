import { tf } from '../i18n/t.ts'

// Page tag (owner's brand pass 2026-12-01): every quote carries a small mono footnote, "p. 7 ·
// Document name", so the reader always sees where the words come from.
export function PageTag({ doc, page, extra }: { doc: string; page: number; extra?: string }) {
  return (
    <cite className="page-tag">
      {page > 0 ? (
        <span className="page-tag-p">{tf('tag.page', { page: String(page) })}</span>
      ) : null}
      <span>{doc}</span>
      {extra ? <span>{extra}</span> : null}
    </cite>
  )
}
