# Pilot kit

Copy-paste material for running free pilot reviews. English only; every claim here is also on the site.

| File                       | Use                                                                          |
| -------------------------- | ---------------------------------------------------------------------------- |
| 01_reply_to_interested.md  | Reply when someone wants the pilot                                           |
| 02_pilot_checklist.md      | Your step-by-step for one pilot (1 to 2 hours)                               |
| 03_report_template.md      | Structure of the report you send                                             |
| 04_feedback_questions.md   | The 15-minute feedback call                                                  |
| 05_followup_messages.md    | Day 3 and day 7 follow-ups                                                   |
| 06_consultant_outreach.md  | First message to a DPO consultant                                            |
| 07_founder_outreach.md     | First message to a B2B SaaS founder                                          |
| 08_pilot_tracker.xlsx      | Tracker with dropdowns and a Summary sheet; delete the 3 EXAMPLE rows        |
| 09_one_pager.html / .pdf   | One-page leaflet for consultants                                             |
| 10_offer_sheet.html / .pdf | Paid review offer for consultants (SPRINT4); send once paid reviews are live |
| 11_reply_how_much.md       | Reply to "How much?"                                                         |
| 12_invoice_template.html   | Invoice from your FOP (EUR or USD); fill the yellow fields, print to PDF     |
| 13_review_tracker.xlsx     | Tracker for pilots and paid reviews, with the SPRINT4 columns                |
| CASE_TEMPLATE.md           | Case study fields and the permission email to the client                     |

Regenerate the review tracker with `npx tsx scripts/pilot-kit/make-review-tracker.ts`, and the offer sheet PDF with `npx tsx scripts/pilot-kit/print-pdf.ts docs/pilot-kit/10_offer_sheet.html docs/pilot-kit/10_offer_sheet.pdf`. Regenerate the pilot tracker with `npx tsx scripts/pilot-kit/make-tracker.ts`, and the one-pager with `npx tsx scripts/pilot-kit/make-one-pager.ts` while `npx vite preview --port 4173` runs.
