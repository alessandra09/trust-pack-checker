# Batch QA (SPRINT3 task 2)

Run on 2026-11-28 with `scripts/batch-qa.ts` through the real UI (Chromium, headless, this build).
Files: `eval/fixtures/batch35` (synthetic, made by `scripts/fixtures/make_batch35.py`). The clause texts were written
with the rules in view, so this measures the batch flow (speed, memory, errors, export), not accuracy on unseen drafting.
Checks run without AI, so a clause with a matching passage shows as "Partly found", never "Found in text".

## 35 files

- Files: 35; rows in the table: 32; unreadable files reported: 3.
- Shown on screen: "Analysed 32 documents in 1.0 seconds on this device. A human review is still needed."
- Wall time from click to table: 1.5 s. JS heap after the run: 18 MB.
- Requests outside the site: 0.
- Missing clauses reported as "Not found in text": 24/31.
- Present clauses wrongly reported as "Not found in text": 11/609.

Unreadable files, as shown:

- dpa-33-corrupt.pdf could not be read. The file may be damaged. Open it, save a fresh copy and add it again.
- dpa-34-empty.txt contains no text. If it is a scan, export a text version or paste the text into a TXT file.
- dpa-35-scanned.pdf: This PDF looks scanned. v1 cannot read scanned PDFs. Export a text version or paste the text.

Missed (missing in the key, not reported as not found):

- dpa-01-formal.txt: A28-3-c (Partly found)
- dpa-01-formal.txt: A28-3-g (Partly found)
- dpa-05-plain.md: P-RETENTION (Partly found)
- dpa-18-british.docx: A28-2 (Partly found)
- dpa-18-british.docx: A28-3-g (Partly found)
- dpa-20-plain.pdf: A28-2 (Partly found)
- dpa-21-british.txt: A28-3-c (Partly found)

False alarms:

- dpa-01-formal.txt: P-SUBLIST
- dpa-04-formal.pdf: P-SUBLIST
- dpa-07-formal.md: P-SUBLIST
- dpa-10-formal.docx: P-SUBLIST
- dpa-13-formal.md: P-SUBLIST
- dpa-16-formal.txt: P-SUBLIST
- dpa-19-formal.md: P-SUBLIST
- dpa-22-formal.docx: P-SUBLIST
- dpa-25-formal.md: P-SUBLIST
- dpa-28-formal.pdf: P-SUBLIST
- dpa-31-formal.txt: P-SUBLIST

## 50 files (stress)

- Files: 50; rows: 47; unreadable: 3.
- Shown on screen: "Analysed 47 documents in 1.3 seconds on this device. A human review is still needed."
- Wall time: 1.5 s. JS heap after the run: 21 MB.
- Requests outside the site: 0.
