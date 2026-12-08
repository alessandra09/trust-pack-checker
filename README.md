# Trust Pack Checker

Check a DPA against GDPR Article 28 and draft security questionnaire answers, each backed by a verbatim quote that code has verified in your own documents. Runs entirely in the browser. Not legal advice.

> Status: company mode (questionnaire answers, Art. 28 check, exports), client mode (vendor DPA vs vendor answers), batch review of up to 50 DPAs and the optional AI vendor addendum check all work without AI. The AI drafting mode is switched off on the site (owner's decision, 2026-12-08). See [SPEC.md](SPEC.md) for the plan.

## What it does

- Checks a DPA for the clauses GDPR Art. 28(2), 28(3)(a) to (h) and 28(4) require, plus 8 good practice checks. Each result reads "Art. 28(3)(x): clause found" or "clause not found", with the passage.
- Drafts nothing it cannot quote. Every questionnaire question gets one answer status:
  - **Supported**: a sentence in your documents supports the answer. The tool shows the exact quote and the file name. Check that it really answers the question.
  - **Missing**: no supporting passage. No answer is written; you get `[Needs input: ...]` and a suggested owner.
  - **Needs owner**: the fact has to come from a person (for example HIPAA or BAA questions go to Legal (US counsel), insurance to Management).
- Warns about risky wording in any draft or pasted answer ("fully compliant", "GDPR compliant", "100% secure", "never", "always", "guarantee", and "certified", "ISO 27001" or "SOC 2" when no certificate or report is in your documents), with a reason and safer wording.
- Exports open items (every Missing and Needs owner question, grouped by IT, Legal, DPO, Management and Other) as text to paste into a message and as a .csv file.

## What it does not do

- It is not legal advice and gives no "compliant" verdict. It says what is and is not found in the text you provide. A person must review every result.
- It does not answer HIPAA or BAA questions, read scanned PDFs, check documents incorporated by reference, or check that controls exist in practice.
- Text matching without AI can miss a clause written in unusual words, or point to a sentence that only looks relevant. See [docs/LIMITATIONS.md](docs/LIMITATIONS.md).

## Privacy

Everything runs in your browser tab. Files are read locally and never uploaded: there is no backend, no account, no analytics and no cookies. The page's security policy only allows connections to its own website, so document text cannot be sent anywhere else (checked by the browser tests on every build). Fonts are served from the same site. The optional AI mode, which sent selected passages to Anthropic with your own key, is switched off; it can only come back with a new build (`AI_DRAFTING_VISIBLE=true`).

## How to use it in 5 steps

1. Open the site and choose "answering a questionnaire".
2. Add your DPA, and your security or privacy policy if you have them (PDF, DOCX, TXT, MD).
3. Add the customer's questionnaire (XLSX or CSV) and check the detected question column.
4. Click "Check documents". Go through the questions: read each Supported quote, fill in or reject drafts, and fix any risky wording the tool flags.
5. Open "Open items", copy the list or download the .csv, and send each group to the colleague who owns it. Export the filled questionnaire when the answers are in.

## How it works

1. The tool splits documents into clauses and finds candidate passages for each question and each Art. 28 rule (keyword search, no AI).
2. Each question is mapped to a topic (storage location, encryption, retention, access control and logs, sub-processors, breach notification, end of contract, regulatory scope, transfers, certifications, scope of services, and more) and to an owner.
3. Code checks that every quote exists word for word in the cited passage. No verified quote, no "Supported".
4. You review, accept or edit, and export a filled copy of the questionnaire.

Reviewing a vendor (client mode): upload the vendor's DPA and the vendor's answers (XLSX or CSV). Code compares them (breach notice and deletion periods, sub-processor names, EU/EEA claims, audit rights, AI training, security claims), shows both quotes side by side, and drafts questions to send the vendor. No AI is used in client mode.

## Develop

Requires Node 22 or newer.

```
npm install
npm run dev        # local dev server
npm run verify     # lint + typecheck + unit tests + synthetic-pack check + eval + build
npm run e2e        # Playwright end-to-end and axe accessibility checks
```

Pinned toolchain: Vite 8.3, React 19.3, TypeScript 6.0 (TypeScript 7 is not yet supported by typescript-eslint), Tailwind CSS 4.3, Vitest 5.1, Playwright 1.65, ESLint 10.

## Evaluation

`npm run eval` runs the synthetic gold-set evaluation (SPEC section 13), no AI, measured 2026-11-26. Held-out packs are written after the checks they measure, and the checks are not changed after seeing them.

All packs are synthetic and small, so these are early results.

**New packs the checks had not seen (the fair test)**

| Metric                                   | Result |
| ---------------------------------------- | ------ |
| Missing contract clauses found (I)       | 3 / 3  |
| Vendor contradictions found (H)          | 3 / 6  |
| Consistent vendor answers left alone (H) | 4 / 4  |

**Training packs: tuned on these, not a fair test**

| Metric                                                      | Result  |
| ----------------------------------------------------------- | ------- |
| Missing contract clauses found (B, E)                       | 6 / 7   |
| Look-alike clauses wrongly accepted, lower is better (B, E) | 1 / 2   |
| Planted cross-document conflicts flagged (C)                | 5 / 6   |
| Questions with the right passage in the top 5 (C)           | 41 / 44 |
| Vendor contradictions found (D, F, G)                       | 19 / 19 |
| Consistent vendor answers left alone (D, F, G)              | 15 / 15 |

History: v1 found 7 of 11 vendor contradictions on then-new packs F and G; v1.1 fixed those misses and found 3 of 6 on new pack H. v1.2 (owner-approved hint changes to A28-3-a2 and A28-3-b) on new pack I: missing clauses 2/3 before, 3/3 after; present clauses wrongly reported missing 1/9 before, 0/9 after.

Every miss is named, with its reason, on the landing page ("How it was tested") and in `src/data/eval-summary.json`; the eval fails if that list differs from what it measures. AI results will be added after the AI evaluation run.

Also in Sprint 3 (not yet on the live site):

- **What to ask for**: under each Art. 28 element that is partly found, not found or in conflict: why it matters, what to ask, draft wording and a fallback. Labelled "Draft wording for discussion. Not legal advice. Not yet reviewed by a lawyer."
- **Review several DPAs**: up to 50 files checked in the browser, one table of documents × 20 checks (12 Art. 28 checks + 8 good practice checks), XLSX and HTML export. QA in [docs/BATCH_QA.md](docs/BATCH_QA.md).
- **AI vendor addendum check**: a fourth tab in vendor mode, 9 checks (4 restating Art. 28, 5 good practice).
- **Measured run time**: each run shows how long the check took on your device. No time-saved claims.

## Word report (.docx)

Export, then "Report (Word, with comments)", gives the same report as the HTML export in Word format: summary, answers versus DPA, the Art. 28 table with quotes and "What to ask for", gaps, questions to send, and what was not checked. Limits:

- Word comments sit only on verified quotes: the vendor's answer in each mismatch, and the first quote of a partly found, missing or conflicting Art. 28 element. Without AI most Art. 28 elements have no verified quote, so their "What to ask for" text stays in the table, not in a comment.
- Comments are anchored to the quote as printed in the report, not to the vendor's original file. The tool does not edit or comment the vendor's own DOCX.
- Status colours from the HTML report are not carried over; the status is written as text.
- Checked on 2026-11-28: the file passes validation against the Office Open XML schemas (ISO/IEC 29500 plus Microsoft's Word 2010 and 2012 extensions); every comment has a matching start, end and reference; it reopens in python-docx and in LibreOffice 24.2 with all comments, including comments inside table cells, and survives a LibreOffice save. It has not yet been opened in Microsoft Word itself.

## Paid reviews (behind a switch)

Sprint 4 adds a paid review offer: the `/review` page, "from" prices in `src/data/offers.json`, a
paid sample report (`content/sample-dpa-review/`, served at `/sample-report/`), and a hidden case
study page built from `src/data/cases.json`, plus `/eu-deals` (Procurement Readiness Pack for non-EU teams selling to the EU) with a synthetic sample pack. All of it is behind the build flag
`PAID_OFFERS_VISIBLE` (default off). Off, the site is the free tool and free pilot, byte for byte
as before (unit test against `tests/unit/baseline/`). Build with `PAID_OFFERS_VISIBLE=true npm run
build` to see it locally; the deployed site uses the repository variable of the same name. The
case study page appears only when `cases.json` holds a case with `approved: true`. Drafts of the
paid review terms are in `docs/legal-drafts/` (not published); open questions for the owner are in
`docs/OWNER_TODO.md`.

## Limits and privacy

See [docs/LIMITATIONS.md](docs/LIMITATIONS.md), [docs/PRIVACY.md](docs/PRIVACY.md) and [docs/METHOD.md](docs/METHOD.md).

Rules not yet reviewed by a lawyer.
