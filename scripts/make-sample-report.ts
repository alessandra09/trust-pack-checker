import { readFileSync, writeFileSync } from 'node:fs'
import { ingestDocument } from '../src/core/ingest/index.ts'
import {
  PAID_SAMPLE_NAME,
  PAID_SAMPLE_SOURCE,
  paidSampleReport,
} from '../src/app/paidSampleReport.ts'
import { sampleReport } from '../src/app/sampleReport.ts'
import type { ReviewerSelection } from '../src/core/rules/review.ts'
import { nodeAdapters } from '../tests/helpers/nodeAdapters.ts'

// Writes public/sample-report/index.html from the synthetic Pack D vendor sample (free pilot), and
// content/sample-dpa-review/{index,download}.html from a synthetic batch35 DPA (paid review sample,
// served at /sample-report/ only when PAID_OFFERS_VISIBLE is true).
const html = sampleReport(
  readFileSync('eval/packs/pack-d/docs/dpa.md', 'utf8'),
  readFileSync('eval/packs/pack-d/answers.csv', 'utf8'),
)
writeFileSync('public/sample-report/index.html', html)
console.log(`public/sample-report/index.html: ${html.length} bytes`)

const { doc } = await ingestDocument(
  'dpa',
  PAID_SAMPLE_NAME,
  'dpa',
  new Uint8Array(readFileSync(PAID_SAMPLE_SOURCE)),
  nodeAdapters,
)
const { selections } = JSON.parse(
  readFileSync('content/sample-dpa-review/review.json', 'utf8'),
) as {
  selections: ReviewerSelection[]
}
for (const variant of ['page', 'download'] as const) {
  const out = `content/sample-dpa-review/${variant === 'page' ? 'index' : 'download'}.html`
  const paid = paidSampleReport(doc, selections, variant)
  writeFileSync(out, paid)
  console.log(`${out}: ${paid.length} bytes`)
}
