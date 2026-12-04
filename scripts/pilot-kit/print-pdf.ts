import { readFileSync } from 'node:fs'
import { chromium } from '@playwright/test'

// Prints a self-contained HTML file from the pilot kit to an A4 PDF.
// Usage: npx tsx scripts/pilot-kit/print-pdf.ts docs/pilot-kit/10_offer_sheet.html docs/pilot-kit/10_offer_sheet.pdf
const [input, output] = process.argv.slice(2)
if (!input || !output) throw new Error('Usage: print-pdf.ts <in.html> <out.pdf>')
const exec = process.env.PW_CHROMIUM_PATH
const browser = await chromium.launch(exec ? { executablePath: exec } : {})
const page = await browser.newPage()
await page.setContent(readFileSync(input, 'utf8'))
await page.pdf({ path: output, format: 'A4', printBackground: true })
await browser.close()
