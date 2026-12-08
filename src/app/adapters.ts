import type { PDFWorker } from 'pdfjs-dist'
import type { IngestAdapters } from '../core/ingest/index.ts'

type PdfJs = typeof import('pdfjs-dist')
type Mammoth = Pick<typeof import('mammoth'), 'convertToHtml'>

// Browser versions of the parsers (pdf.js v6 uses no eval, so the strict CSP holds). The modules and
// the pdf.js worker are loaded by src/app/engine.ts when the page starts, never on the first file.
export function makeBrowserAdapters(
  pdfjs: PdfJs,
  mammoth: Mammoth,
  pdfWorker: PDFWorker,
): IngestAdapters {
  return {
    loadPdf: (data) => pdfjs.getDocument({ data, worker: pdfWorker, verbosity: 0 }).promise,
    docxToHtml: async (bytes) => {
      const arrayBuffer = bytes.buffer.slice(
        bytes.byteOffset,
        bytes.byteOffset + bytes.byteLength,
      ) as ArrayBuffer
      return (await mammoth.convertToHtml({ arrayBuffer })).value
    },
  }
}
