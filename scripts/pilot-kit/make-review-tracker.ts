import ExcelJS from 'exceljs'

// Writes docs/pilot-kit/13_review_tracker.xlsx (SPRINT4 task 5): one row per conversation, pilot or
// paid review, with the columns from the sprint, dropdowns, and a Summary sheet. No example rows.
const REVIEW_TRACKER_COLUMNS = [
  ['Date', 12],
  ['Contact', 24],
  ['Segment', 18],
  ['Documents', 11],
  ['Tool time (s)', 12],
  ['Owner review time (min)', 14],
  ['Outcome', 18],
  ['Paid (Y/N)', 10],
  ['Amount', 12],
  ['Case permission (Y/N)', 14],
] as const

const LISTS: Record<string, string[]> = {
  C: ['DPO consultant', 'Small law firm', 'SaaS vendor', 'B2B buyer'],
  G: ['Asked price', 'Quote sent', 'Pilot done', 'Paid review done', 'No reply', 'Declined'],
  H: ['Y', 'N'],
  J: ['Y', 'N'],
}
const ROWS = 500

async function main() {
  const wb = new ExcelJS.Workbook()
  const ws = wb.addWorksheet('Reviews', { views: [{ state: 'frozen', ySplit: 1 }] })
  ws.columns = REVIEW_TRACKER_COLUMNS.map(([header, width]) => ({ header, width }))
  ws.getRow(1).font = { bold: true }
  for (let r = 2; r <= ROWS; r++) {
    ws.getCell(`A${r}`).numFmt = 'yyyy-mm-dd'
    for (const [col, list] of Object.entries(LISTS))
      ws.getCell(`${col}${r}`).dataValidation = {
        type: 'list',
        allowBlank: true,
        formulae: [`"${list.join(',')}"`],
      }
    // Measured values only: the tool's own run time and the owner's timer.
    for (const col of ['D', 'E', 'F', 'I'])
      ws.getCell(`${col}${r}`).dataValidation = {
        type: 'decimal',
        operator: 'greaterThanOrEqual',
        allowBlank: true,
        formulae: [0],
      }
  }

  const s = wb.addWorksheet('Summary')
  s.columns = [{ width: 36 }, { width: 14 }]
  const col = (c: string) => `Reviews!${c}2:${c}${ROWS}`
  const rows: [string, string][] = [
    ['Rows with a contact', `COUNTA(${col('B')})`],
    ['Paid reviews (Paid = Y)', `COUNTIF(${col('H')},"Y")`],
    ['Amount invoiced (sum of Amount where Paid = Y)', `SUMIF(${col('H')},"Y",${col('I')})`],
    ['Documents reviewed', `SUM(${col('D')})`],
    ['Average tool time (s)', `IFERROR(AVERAGE(${col('E')}),0)`],
    ['Average owner review time (min)', `IFERROR(AVERAGE(${col('F')}),0)`],
    ['Case permissions (Y)', `COUNTIF(${col('J')},"Y")`],
  ]
  s.getRow(1).values = ['Measure', 'Value']
  s.getRow(1).font = { bold: true }
  rows.forEach(([label, formula], i) => {
    s.getCell(`A${i + 2}`).value = label
    s.getCell(`B${i + 2}`).value = { formula, result: 0 }
  })
  s.getCell(`A${rows.length + 3}`).value =
    'Amount is summed as entered: if you invoice in both EUR and USD, the sum mixes them.'
  await wb.xlsx.writeFile('docs/pilot-kit/13_review_tracker.xlsx')
}

void main()
