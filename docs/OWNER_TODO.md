# Owner to-do: paid reviews (SPRINT4)

Answer in this file (or in the project thread) and Claude updates the site and drafts. Nothing
paid is visible on the site until step 8.

## Questions

1. **Retention of client documents (paid reviews).** How many days after delivery are documents
   deleted? The pilot uses 7 days after the report (Privacy page, 2026-11-29). Same for paid?
   Answer: [DAYS]
2. **Show the retention promise on /review?** The page can say: "Documents you send for a review
   are used only for that review and deleted after delivery, unless you ask me to keep them."
   It stays hidden until you confirm (`retentionConfirmed` in `src/data/offers.json`).
   Answer: [YES / CHANGE TO ...]
3. **Refund policy.** When does a client get a refund or a lower price (for example a late report,
   or a report the client disputes)? Fill section 6 of `docs/legal-drafts/PAID_REVIEW_TERMS.md`.
   Answer: [POLICY]
4. **Lawyer sign-off on the 20 rules.** A lawyer reads the 20 checks (12 Art. 28 checks + 8 good
   practice checks in `src/data/art28.rules.json`) and the "What to ask for" drafts, and section 9
   (limits of liability) of the terms. Until then the footer keeps "Rules not yet reviewed by a
   lawyer." Answer: [LAWYER NAME, DATE] or [NOT YET]
5. **When is the invoice sent?** SPRINT4 says both "sent after the request is confirmed"
   (section 1) and "invoice after delivery, no payment before you accept the scope" (task 1). The
   page, offer sheet and terms use "after delivery". Keep it? Answer: [AFTER DELIVERY / OTHER]
6. **Turnaround for Batch of 10 and the readiness check.** The page says "Turnaround agreed with
   you before we start". Give fixed times if you want them shown. Answer: [HOURS OR KEEP]
7. **Invoice details.** Payment term (days), who pays bank fees, and any tax note your accountant
   says an FOP invoice to a foreign client must carry. Fill `docs/pilot-kit/12_invoice_template.html`
   and section 5 of the terms. No tax advice is given here.
8. **Read the paid sample report** (`content/sample-dpa-review/index.html`). It says "Reviewed by
   Oleksandra Hordieieva using Trust Pack Checker", so check the reviewer selections in
   `content/sample-dpa-review/review.json` yourself (17 checks marked found or partly found, 3 not
   found). Answer: [CHECKED / CHANGE ...]
9. **Older pilot one-pager** (`docs/pilot-kit/09_one_pager.html`) has a speed claim in its title. SPRINT4 allows no time claims without measured data. Replace with the new offer sheet
   (10) or change the title? Answer: [REPLACE / KEEP]

10. **Procurement Readiness Pack price** (`/eu-deals`). The page uses the sprint's default "from USD 250 for the first pilot clients, then from USD 400" (`src/data/eudeals.json`). Keep or set your own? Answer: [KEEP / PRICES]
11. **Ukrainian version of `/eu-deals`.** Not made: legal text is not machine-translated. Write it yourself if you want one.

## Turning paid offers on (after 1 to 4 are answered and you say "yes")

1. GitHub repository > Settings > Secrets and variables > Actions > Variables: add
   `PAID_OFFERS_VISIBLE` with the value `true`.
2. Run the CI workflow on `main` (deploy). To turn paid offers off again, set the variable to
   `false` and deploy again.
3. Publish the paid review terms and privacy section only after questions 1, 3 and 4 are answered.

## Status

| Item                                     | Status                     |
| ---------------------------------------- | -------------------------- |
| `PAID_OFFERS_VISIBLE`                    | off (default)              |
| Retention wording on /review             | hidden, waiting for answer |
| Paid review terms (`docs/legal-drafts/`) | draft, not published       |
| Lawyer review of the 20 rules            | not done                   |
| Case studies (`src/data/cases.json`)     | empty, page hidden         |
