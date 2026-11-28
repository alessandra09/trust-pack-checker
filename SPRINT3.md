# SPRINT3: From "finds problems" to "tells you what to do about them", plus trust-focused design fixes

Written 28 Nov 2026. Same rules as SPRINT2.md section 1 (autonomy, no analytics, no third-party scripts, honesty rules, branch per task, verify green, merge after CI, no public deploy without the owner's "yes"). Pre-approved new dependency: `docx` (dev or runtime, pinned) for Word export. Anything else: ask first.

## 0. Why this sprint

Market check (Nov 2026): competitors in questionnaires already cite sources (Wolfia from $500/month, Vanta and Drata with questionnaire caps, Responsive from $10,000/year); DPA review tools (GenieAI, Spellbook, Luminance, OneTrust, Ironclad) target large legal teams. Our gap: small B2B companies and DPO consultants who review DPAs occasionally. Buyers pay for the fix and for saved hours, not for the finding. So: (1) what to ask the other side, (2) many DPAs at once, (3) the new risk area of AI vendors' DPAs. Plus design changes backed by trust research (clear labels, upfront disclosure, visible people, uncluttered layout).

## 1. Decisions already made (do not re-ask)

- All suggested wording is plain-English paraphrase of the Article 28 requirement written by you, not copied from other firms' templates. Label every suggestion: "Draft wording for discussion. Not legal advice. Not yet reviewed by a lawyer."
- Legal facts keep `source` and `lastVerified` in `/src/data/*.json`. Anything you cannot verify is marked "to verify" and hidden from the UI.
- Core requirement vs good practice distinction stays: never present good practice as a legal requirement.
- No claims of time saved on the site until the owner records real pilot data. The tool may show its own measured run time ("analysed in 14 s on this device") because that is a fact.
- Contact: oleksandrahordieieva+pilot@gmail.com. Product name unchanged.

## 2. Tasks (in order, each with acceptance criteria)

### Task 1. "What to ask for" for every finding

For each of the 20 Art. 28 rules, in `/src/data/art28.asks.json`: (a) a one-sentence plain explanation of why it matters, (b) "Ask the other side" (a short request, 1 to 2 sentences), (c) "Draft wording" (2 to 4 sentences, plain English, paraphrasing the Article requirement), (d) "Fallback" (a weaker acceptable position, marked as a business choice, not a legal one), (e) `source` and `lastVerified`.
UI: under each finding that is PARTIAL, NOT_FOUND or CONFLICT show a collapsed "What to ask for" panel with a Copy button. Include in the HTML report and the vendor questions list. Never show it for FOUND.
Acceptance: all 20 rules have all fields (unit test); no forbidden words (compliant, certified, safe, guaranteed); label shown on every panel; keyboard accessible; axe clean; copy button copies plain text.

### Task 2. Batch mode: many DPAs, one table

Flow: "Review several DPAs" accepts up to 50 files at once (drag and drop plus file picker), runs them in a worker pool in the browser (2 to 4 workers, memory guard, cancel button, per-file progress, per-file error without stopping the batch). Output: one table, rows = documents, columns = the 20 checks with status chips (icon plus text), plus a total row per status. Sort, filter (show only documents with NOT_FOUND or CONFLICT in selected checks), click a cell to open that document's evidence. Export: XLSX (one summary sheet, one sheet per document with quotes and pages) and HTML report. Show "analysed N documents in M seconds on this device" as a measured fact.
Tests: generate 35 synthetic DPAs in `eval/fixtures/batch35/` (varied drafting styles, some deliberately defective, a few unreadable) with an answer key; run through the real UI with Playwright; record time, memory and results in `docs/BATCH_QA.md`. Also a stress case with 50 files.
Acceptance: all readable files appear in the table; unreadable files shown as errors with a plain message; exported XLSX reopens and matches the screen; no network requests; results equal single-file runs for the same documents (unit test).

### Task 3. AI vendor DPA check (new rule set)

Add a rule set for DPAs and terms of vendors that provide AI services, in `/src/data/aivendor.rules.json`, with `source`, `lastVerified` and `kind` (core legal requirement only where tied to Art. 28 text; everything else "good practice"). Topics: use of customer data for model training or improvement, model or infrastructure sub-processors and how changes are notified, retention and deletion of prompts, outputs, logs and embeddings, data location and transfers, human review of content by the vendor, security incident notice, audit and information rights, customer opt-out and deletion at end of contract. Reuse the engine; show as an optional extra module "AI vendor addendum check" in vendor mode.
Evaluation: write a new synthetic pack (3 vendor documents, answer key written first, not tuned afterwards, used once as held-out; record in `docs/METHOD.md` and the results data file with N).
Acceptance: rules documented with sources; module off by default and clearly labelled; held-out result published with misses; no verdict words.

### Task 4. Trust-focused design fixes (from NN/g and credibility research)

Evidence base: NN/g "Trustworthy design" (clear descriptive labels, generous white space, upfront disclosure, visible people, real content, external footprint; vague labels, typos, broken links, dark and cluttered layouts reduce trust). Apply:

1. Upfront disclosure block on the landing page: "What it costs": the tool is free; pilot reviews are free in exchange for feedback; paid reviews will be priced per document, ask for a quote. Contact email visible in header menu and footer (not only on the pilot page).
2. "Who is behind this" mini section: name, role, one factual sentence (her role grew from billing reconciliation to leading GDPR compliance), LinkedIn link, and an optional photo slot (circular, 96 px) that renders only if `public/owner.jpg` exists. No stock photos anywhere.
3. "On the web" slot: links to LinkedIn and, only when real, quotes from pilot users with written permission. Keep the section hidden until at least one real quote exists. No placeholder or fake quotes.
4. Plain labels: review all navigation and button labels for clarity ("Try with sample data", "Request a free pilot review", "How it was tested"). No clever names.
5. Page begins with a short TL;DR structure: headline, one-sentence value, the quote card, three facts. Keep guided flow; do not add decorative animation.
6. Quality hygiene: add a CI check for broken internal and external links (external only in a scheduled job, not blocking), a spellcheck over all page text and data files, and fail the build on typos in en.json.
7. Keep light theme default, dark as option. No gradients or glass effects.
   Acceptance: Lighthouse at least 96/100/100 maintained; axe clean; link check and spellcheck pass; screenshots at 360, 768, 1280 in `docs/design/`.

### Task 5. Run time and honest effort log

Show the measured analysis time on the results screen and in reports ("Analysed in N seconds on this device. A human review is still needed."). Stored only in the exported report, never sent anywhere. Add to the pilot kit tracker a column "tool time (s)" and "owner review time (min)".
Acceptance: values come from real timers; unit test; no claim about savings anywhere.

### Task 6. Word export with comments (optional, time-box half a day, do last)

Export the vendor review as a .docx: findings table, quotes, "What to ask for" text, and Word comments anchored to the quoted passages where possible. If anchoring is not feasible, put them as a table. Document limitations honestly in the README.
Acceptance: file opens in Word and LibreOffice; content equals the HTML report.

### Task 7. Documentation and results update

Update README, CHANGELOG, `docs/METHOD.md`, results history (new version entry), landing summary generated from data. Update `docs/pilot-kit` one-pager and replies to mention the new features only if live. Add a section to `docs/QA_REPORT.md` for tasks 1 to 5.

## 3. Stop conditions and final report

Same as SPRINT2 sections 6 and 7. Final report: what shipped per task (one line), the batch run numbers (documents, time, accuracy against the key), the AI-vendor held-out result with misses, Lighthouse scores, blockers, and what the owner must do (maximum five items). Do not deploy until the owner says yes.
