# Changelog

## Tool works offline after the first visit (2026-12-08, not deployed)

Report: first external tester, "It calls several scripts that can't work offline". Results in [TEST_REPORT.md](TEST_REPORT.md).

**Cause.** The parsers, ExcelJS and the batch worker were downloaded only when the first file was added. With no network at that moment (offline, a dropped connection, a filter, or a new deploy that renamed the files) the download failed, every file was reported as "could not be read", and the result said "Analysed 0 documents".

**Fix.**

- The tool's parts (document readers, PDF engine and its worker, ExcelJS, batch workers) load when the page starts, not on the first file (`src/app/engine.ts`). A small status says "Loading tool components..." or "Ready", and "Check documents" stays disabled until ready.
- A service worker (`dist/sw.js`, written by `scripts/service-worker.ts`) keeps a copy of every script, worker, font and page, so after the first visit the tool starts and checks documents with no network. Hero videos are not kept. Everything is self-hosted; no CDN, no external fonts.
- If the parts cannot load, the page says "The tool components could not be loaded. Reload the page. If it keeps happening, tell the author." and no file is blamed. "Could not be read" is shown only when the file itself fails.
- A PDF with no text layer says "This PDF has no readable text (probably a scan). Use a text PDF or DOCX."
- A run where no file could be read says "No document could be checked." instead of "Analysed 0 documents".
- "Nothing is uploaded" is replaced by "The tool code loads from this site. Your documents are never sent anywhere." A browser test checks that no request carries document content.
- Privacy page: one sentence added about the browser keeping a copy of the site's code (never documents).
- Not added: the "Works offline after first load" note, because the page still does not run from a saved file (`file://`).

## Hardening and answer statuses (2026-12-08, not deployed)

Brief: owner's improvement brief of 2026-12-08. Acceptance results in [TEST_REPORT.md](TEST_REPORT.md).

### P0 audit: bugs found and fixed

| Area                  | Before                                                                                                                                                                                                                | After                                                                                                                                                                                                                                                                                                                                              |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Network               | The optional AI mode could send selected passages to api.anthropic.com (with consent and the user's own key), and the security policy allowed that host.                                                              | Owner's decision: AI drafting is behind a build switch `AI_DRAFTING_VISIBLE`, off by default. Off, the AI panel is gone and the security policy allows connections to this site only (`connect-src 'self'`). Privacy and Terms paragraphs about AI mode give way to versions without it. CI still tests the AI path on a build with the switch on. |
| Questionnaire reading | A question under 20 characters ("SSO supported?"), a question over 300 characters, or a numbered requirement sentence ("The supplier must encrypt data at rest.") was taken as a section title and silently left out. | Rows ending in "?", rows over 300 characters and numbered rows ending in a full stop are read as questions. Short labels without "?" are still section titles.                                                                                                                                                                                     |
| File encodings        | A TXT saved as "Unicode" by Windows Notepad (UTF-16) came out as garbage. A CSV saved by Excel on a Cyrillic Windows (windows-1251) turned Ukrainian letters into replacement marks.                                  | Encoding read from the byte order mark, then strict UTF-8, then windows-1251 or windows-1252. A guessed encoding shows a warning with the file name.                                                                                                                                                                                               |
| Question text         | The question list cut long questions with "..."                                                                                                                                                                       | The whole question is shown and wraps; it is never shortened in the list, the panel or any export.                                                                                                                                                                                                                                                 |
| Art. 28 results       | The result showed a status chip only.                                                                                                                                                                                 | Each rule shows "Art. 28(3)(x): clause found / possible clause found, read it to confirm / clause not found". The gaps list uses the same wording.                                                                                                                                                                                                 |
| Filters               | A status filter stayed on after switching tabs, so the next tab could look empty.                                                                                                                                     | Switching tabs resets the filter.                                                                                                                                                                                                                                                                                                                  |

Checked and left as they were:

- Art. 28 rules: all of Art. 28(2), 28(3)(a) to (h), the last subparagraph of 28(3) and 28(4) have a rule with the article number; the requirement texts match the GDPR wording. No check was missing. Weak hints that can give a "possible clause" on an unrelated sentence are listed under remaining risks in TEST_REPORT.md; they were not changed, because a hint change has to be measured on a new unseen pack.
- External requests at run time: none. Fonts, images and the hero video are served from the site. Links (LinkedIn, EDPB guidance) are only followed when clicked.
- Ukrainian and other non-English documents: read without errors, quotes with apostrophes and guillemets verify; the existing "English only" warning stays because the keyword matching is English.
- Limits (25 MB, 300 pages, 2,000 rows) and unsupported file types already gave clear messages.

### New: answer status per question (Feature A)

- Every question shows Supported, Missing or Needs owner, in the list, the filters, the overview and the panel (`src/core/qa/status.ts`).
- Supported only with a quote that `verifyQuote` confirmed: an AI answer marked found, a passage the user selected, or (without AI) the passage sentence that shares the question's words and matches a topic keyword. The panel shows the exact quote, file name and page.
- Missing: no answer is drafted; the panel and the Excel export show `[Needs input: ...]` and a suggested owner.
- Needs owner: HIPAA, BAA and PHI questions (Legal (US counsel), with "HIPAA and BAA questions need legal review."), insurance (Management), requests for a new commitment such as "will you sign" (Legal), passages that disagree, and AI answers that are only partly quoted.
- Topics added: regulatory scope (GDPR, UK GDPR, other laws, DPA), scope of services (calls, recordings, voicemail, call logs, transcription), HIPAA and BAA. More keywords for UK Addendum, data residency, SSO, audit logs and deletion on request. Topic owners and missing-fact texts in `src/data/owners.json`.
- Excel export: new columns "Answer status" and "Suggested owner".

### New: overclaim warning (Feature B)

- Under the draft answer: each risky phrase highlighted, with a one-line reason and safer wording (`src/core/qa/overclaim.ts`, list in `src/data/overclaims.json`). "Certified", "ISO 27001" and "SOC 2" are flagged only when no certificate or report is in the documents; "never", "always" and "guarantee" are not flagged in a sentence copied from the documents.

### New: open items (Feature C)

- "Open items" tab: every Missing and Needs owner question grouped by IT, Legal, DPO, Management and Other, with "Copy as text" and "Download .csv" (UTF-8 with byte order mark for Excel). Each line: owner, question number, original question text, status, what is missing. Cells that a spreadsheet would run as a formula get a leading apostrophe.

### Polish (P2)

- Answer library entries now carry `lastVerified` and `owner` (optional, so older library files still load); the panel shows them with a suggestion.

## Sprint 4, task 8: Procurement Readiness Pack (2026-12-04, not deployed)

- `/eu-deals` (flag on only): offer for non-EU SaaS and IT outsourcing teams whose EU clients ask for a DPA, a sub-processor list or a security questionnaire. Problem sentence, fixed four-part scope, "from USD 250 for the first pilot clients, then from USD 400" (`src/data/eudeals.json`), 3 to 5 working days, what it is not, how it works, what I need from you, one primary button "Request a pilot" (prefilled email). Linked from `/review`.
- `/eu-deals/sample-pack/`: the pack for a fictional company, built by `buildPack` (`src/core/pack/pack.ts`) only from the intake in `src/data/sample-eu-pack.json`; every missing fact reads "To be confirmed by your technical team". Starter record follows the Art. 30(2) GDPR field list; part 1 links to the DPA sample report. Labelled "Synthetic sample, not a real client." at the top and bottom.

## Sprint 4: paid review service, behind a switch (2026-12-04, not deployed)

- Safety switch: build flag `PAID_OFFERS_VISIBLE` (default off). Off, the landing page and footer render byte for byte as on the live site (baseline test); `/review` and the paid sample are not built. The deploy build reads the repository variable `PAID_OFFERS_VISIBLE`; CI also builds and tests the "on" state on every run.
- `/review`: what you get, the three offers with "from" prices and turnaround (`src/data/offers.json`), how it works in four steps, what stays private (the retention promise stays hidden until the owner confirms it), FAQ, one primary button "Request a review" that opens a prefilled email.
- Paid sample report: the tool's HTML export of a fictional DPA from `eval/fixtures/batch35` (3 pages), with the reviewer's selections recorded in `content/sample-dpa-review/review.json` and checked word for word, the line "Reviewed by Oleksandra Hordieieva using Trust Pack Checker", and "Synthetic sample, not a real client" at the top and bottom (repeated on every printed page). Page at `/sample-report/` plus a file to download (flag on only).
- Case studies: `src/data/cases.json` (empty) with schema validation, `/cases` page and footer link only when an approved case exists; `permissionRef` is never rendered. Template and permission email in `docs/pilot-kit/CASE_TEMPLATE.md`.
- Legal drafts (not published): `docs/legal-drafts/PAID_REVIEW_TERMS.md` and `PAID_REVIEW_PRIVACY.md`, liability marked "TO BE REVIEWED BY A LAWYER", owner fields in brackets.
- Pilot kit: offer sheet (HTML + one-page PDF), "How much?" reply, invoice template (FOP, EUR or USD, no tax advice), review tracker with the Sprint 4 columns.
- Landing (flag on): "Paid reviews" text link under the hero; "What it costs" says pilot reviews are free for feedback and written permission to quote, paid reviews from EUR 149 per document.
- `docs/OWNER_TODO.md`: nine questions (retention days, refund policy, lawyer sign-off on the 20 rules, invoice timing and more) and how to turn the switch on.

## iPhone Safari fixes and brand identity (2026-12-01, not deployed yet)

- Header "Free review" button: shown and hidden with `display` only (the opacity and visibility fade left iOS Safari painting a blue pill with a black block in dark mode); its colours and text fill are set on the button; the sticky header has a solid background.
- Hero quote card: the highlight is the background of the one text span (flat gradient band, swept with `background-size`), no `<mark>` and no `box-decoration-break`.
- "Built by": only the name is a link; the rest is plain text.
- Owner photo: 96 px (phone) / 120 px (desktop) rounded square, radius 12 px, 1 px hairline, square crop of the source at 2x. Not rendered when the source is missing or under 400 px (`src/core/owner/photo.ts`).
- "proof." marker: theme marker colours (light #FFE066 at 70 %, dark #E6C200 at 45 %), lower 40 % of the letters, slight skew, rounded ends, one 400 ms sweep.
- Brand: new logo (page corner with one highlighted line) in header, favicon, OG image, HTML and Word report, carousels; tokens ink blue, marker yellow, paper cream, graphite; IBM Plex Mono (OFL, Latin, 400 only, 15 KB) for citations, page tags and status labels; every quote has a mono page tag "p. 7 · Document"; "Found in text" chip stamps in (scale 0.96 to 1, 150 ms).
- Tests: Playwright WebKit projects (iPhone 13, iPhone 14, desktop Safari) next to Chromium; `visual.spec.ts` checks the header button label is painted with 4.5:1 contrast in both themes, no text on a background of its own colour, the quote is one text layer, byline and photo rules, and takes screenshots at 360/390/768/1280 in light and dark. CI installs WebKit.

## Fixes for typical AI mistakes (2026-11-30)

- Copy buttons said "Copied" even when the browser refused the copy (plain http, denied permission). They now say so and ask to copy by hand. Shared helper `src/app/clipboard.ts` + `useCopy`, with unit tests.
- Exports (XLSX, Word, batch XLSX) failed silently when the file could not be made; they now show a notice.
- Batch check: a crashed worker no longer leaves the run waiting forever.
- "How it was tested" said "Seven synthetic packs" while it lists 12; the count now comes from `eval-summary.json`.
- One quotation mark style in UI copy; the tab list label moved to `en.json`.
- Copy test now also fails on typical AI-writing tells (em dashes, hype words such as "seamless", "leverage", "unlock", "100%"), on stale number words in the test intro, and on curly quotes.
- This changelog marked four deployed releases as "not deployed yet".

## Conversion pass (2026-11-30, deployed 2026-11-30)

- Hero: a 7.6 s muted loop of the real app on the synthetic sample (add a DPA, the 20 Art. 28 checks, one opened to its passage), recorded with `npm run hero-video` (Playwright + ffmpeg). WebM 0.32 MB and MP4 0.35 MB, WebP poster, visible caption as text alternative, Pause button. It does not play under reduced motion and loads nothing until it plays. The quote card moved out of the hero (the OG image still uses it).
- Two equal-size top buttons: "See a sample report" and "Request a free pilot review"; "Try with sample data" is now a link below them.
- Measured results: three short stat lines from `eval-summary.json` with one small-sample note, instead of one long sentence.
- Free pilot: two cards (companies, DPO consultants), one primary button each; shared terms below. "Tell me what's missing" moved to "Who is behind this".
- Step numbers are large and sit on one line with their icons. Section copy is about a third shorter; every disclaimer stays.
- Lighthouse mobile on the landing page: 100 / 100 / 96 / 100, layout shift 0 (was 97 / 100 / 96 / 100).

## Purposeful motion (2026-11-29, deployed 2026-11-29)

- Landing and results only; Privacy, Terms, About and the guides stay plain. Following NN/g's guidance that motion should give feedback or show state, and stay between 100 and 400 ms.
- The example quote card: the marker sweeps over the quoted words in 400 ms the first time the card is on screen.
- Results: rows arrive one by one, 100 ms apart (capped at 6 steps, so a long list waits at most 0.6 s), and each status chip lights up briefly. Only on first show, not on every filter change.
- Landing sections fade up once in 250 ms as they scroll into view.
- Skeleton rows shaped like results while a check runs. The looping shimmer is gone, and the score ring and status bar now animate in 400 ms (were 900 and 700 ms).
- `prefers-reduced-motion` turns all of it off and shows every section at once. No gradients, parallax, 3D or autoplay.
- New tests: no CSS animation or transition is longer than 400 ms and nothing loops (unit), and the browser runs no animation longer than 400 ms on the landing page or results, none at all under reduced motion (e2e). Lighthouse mobile on the landing page: 96 / 100 / 96 / 100, layout shift 0.

## v1.6, Sprint 3 (2026-11-28, deployed 2026-11-29)

- Privacy, Terms and About approved by the owner (2026-11-29): the "Draft" banner is removed from Privacy and Terms. Privacy now links to the About page for contact details and names the provider (sole proprietor, Ukraine), the legal basis for email, Google as the email provider, where data is processed, and retention (emails up to 12 months, pilot files deleted within 7 days after the report). Terms: "to the extent permitted by law" added to the liability sentence. The footer "Rules not yet reviewed by a lawyer." stays.

- Task 1: "What to ask for" under every Art. 28 finding that is partly found, not found or in conflict: why it matters, what to ask, draft wording and a fallback, labelled "Draft wording for discussion. Not legal advice. Not yet reviewed by a lawyer." It has a Copy button and also appears in the vendor questions list and the HTML report. Data in `src/data/art28.asks.json`.
- Task 2: "Review several DPAs": up to 50 files at once, checked in your browser by 2 to 4 workers, with per-file progress, a Stop button and plain errors for unreadable files. One table (documents × 20 checks) with totals, sorting, a filter for documents with gaps, evidence per cell, and XLSX and HTML exports. The screen shows the measured time ("Analysed N documents in M seconds on this device"). QA on 35 synthetic DPAs and a 50-file stress run in `docs/BATCH_QA.md`.
- Task 3: optional "AI vendor addendum check" tab in vendor mode (off until you run it): 9 checks, 4 restating Art. 28 and 5 marked good practice. Held-out pack of three fictional AI vendors: missing items found 7 of 9, present items wrongly reported missing 2 of 18 (v1.6 in the results history, misses published).
- Task 4: trust fixes from NN/g's trustworthy-design guidance: "What it costs" block (tool free, pilots free for feedback, paid reviews priced per document on request), "Who is behind this" with an optional photo slot (shows only if `public/owner.jpg` exists), an "On the web" section that stays hidden until a real quote with written permission exists, contact email in the header and footer, internal link check on every build and a weekly external link check that never blocks. Removed one time-saving claim from the questionnaire guide.
- Task 5: measured run time. After each check the results screen says "Analysed in N seconds on this device. A human review is still needed." The same line goes into the HTML report. The time covers reading, checking and AI drafting, not the time spent on the consent screen. The pilot tracker has two new columns, "Tool time (s)" and "Owner review time (min)", with averages on the Summary sheet. No time-saved claims.
- Task 6: Word export of the report (.docx) with the same text as the HTML report and Word comments on the verified quotes (mismatch details, questions to send, "What to ask for" draft wording). Opens in LibreOffice; limits listed in the README. Uses the `docx` library (pinned 9.16.2), loaded only when you click the export.
- Task 4.6: spellcheck (cspell 10.6.0, dev only, owner-approved) over `en.json`, the data files, the static pages and the sample report; it runs in `npm run verify`, so a typo fails CI and blocks the deploy. First run found no typos.
- Task 7: tool version 1.6 (shown in reports), README, METHOD and QA report updated. The pilot kit is unchanged until these features are live.

## Design pass, DESIGN2 (2026-11-27, deployed 2026-11-28)

- Light "paper" theme by default (warm off-white, ink-blue accent); the dark theme follows the system setting and the toggle. All colours, spacing, radius, shadow, type and motion come from `src/styles/tokens.css`.
- Self-hosted Source Serif 4 (headlines) and Inter (UI), SIL Open Font License. About 100 KB of fonts load on the English pages; JetBrains Mono and the Fontsource packages were removed.
- Landing in the DESIGN2 order: hero with the quote card as a document excerpt, name and role under the headline, one primary button per screen; proof strip, how it works, two use cases, measured results with one line of context beside the vendor number, one merged pilot and consultants section, footer. The "best on a desktop" note now shows only in the tool screens.
- Tool screens: 44 px touch targets, a progress panel with the real steps of a check and skeleton rows, error messages that say what to do next, and no horizontal scroll at 360 px on the review screen.
- New checks: contrast AA for every text and status chip pair in both themes, reduced motion, one primary button per screen, axe in the dark theme, and font size. Screenshots before and after are in `docs/design/`.

## Landing polish (2026-11-27)

- Hero: name and role under the headline, one primary button ("Request a free pilot review"), the sample buttons secondary, and the quote card in place of the results line.
- Results stay further down with one line of context ("the checks are still improving, and every miss is listed"). All disclaimers unchanged.

## v1.5 (2026-11-27)

- Owner-approved hint fixes for the two N2 misses (A28-3-d, A28-3-f). Requirement text and severity unchanged.
- New unseen pack N3, keyed before any run and measured before and after: missing clauses 2/3 → 3/3, false alarms 2/9 → 1/9. The remaining miss (A28-4, "remains responsible") is published and not fixed.
- N2 moved to the training packs; its first result stays in the version history.
- Every result now shows how many packs it comes from, with "small sample" (for example "6/6 missing clauses found (2 packs, small sample)"). The eval checks the pack counts too.

## Unreleased (Sprint 2)

### Before deploy

- Pilot and contact email is now oleksandrahordieieva+pilot@gmail.com (owner's choice); one-pager regenerated with it and the current results.

### Task 1: pilot page and landing

- Results summary sentence from the data file ("On packs the checks had not seen: ..."); training packs, misses and history behind one toggle.
- Consultant block with the owner's copy, linking to the pilot page.
- Static pages prerendered after build: `/pilot/`, `/privacy/`, `/terms/`, `/about/`, each with its own title, description and canonical URL, readable without JavaScript.
- Pilot page with a request form that builds a `mailto:` link (nothing sent or stored) and a plain email fallback.
- Old `#/privacy` links redirect to the static pages.
- Tests: landing and pilot page at 360, 390, 768 and 1280 px (no overflow, axe clean), mailto content, no-JS fallback, summary equals the data file.

### Task 2: pilot kit

- `docs/pilot-kit/`: reply, checklist, report template, feedback questions, follow-ups, consultant and founder outreach (three versions, critique, best final), tracker XLSX with dropdowns and Summary formulas, one-pager HTML and PDF.

### Task 3: report export

- The HTML report now has mode, tool and prompt versions, summary counts, gaps, questions to send the other side (vendor mode), drafted answers with quotes (company mode), "What this tool did not check" and the full disclaimer. It makes no requests and prints cleanly.
- `/sample-report/` shows the report on the synthetic vendor sample with the banner "Sample on fictional documents".
- Tests: only verified quotes are printed, every FOUND answer shows its quote, exported files open offline and print to PDF in both modes.

### Task 4: QA through the real UI

- Synthetic fixture generator (`eval/fixtures/make_qa_fixtures.py`) and UI runner (`eval/fixtures/run-qa.ts`): 27 scenarios (DPAs in four formats, questionnaires from 20 to 1,999 rows, vendor DOCX/PDF + XLSX, nine edge cases). All pass; see `docs/QA_REPORT.md`.
- Fixed: questionnaire sheet choice, header below title rows, ID column, hidden-row count, PDF line breaks splitting sentences, DOCX/PDF sub-processor rows.

### Task 5: SEO and content pages

- Two guides: "GDPR Article 28 checklist for processor agreements (DPA)" (built only from `art28.rules.json`) and "How to answer a customer security questionnaire without guessing", with last-verified dates, a not-legal-advice line and sources.
- Titles, descriptions, canonical URLs, Open Graph and Twitter tags on every page; `public/og.png` (1200 x 630) from `npm run og`; `sitemap.xml`; `robots.txt`; JSON-LD `SoftwareApplication` on the landing page (no ratings, no prices). Stable `#how-it-was-tested` anchor linked from the footer.
- Landing loads about 0.6 MB less JavaScript: PDF, DOCX, XLSX and AI libraries load on first use. Lighthouse mobile: performance 96 (was 69), accessibility 100, best practices 96, SEO 100.

### Task 6: fresh unseen pack

- New synthetic pack N2 ("Processing Terms", new drafting style), keyed before a single no-AI run. Results published as measured: missing clauses 2 of 3, present clauses wrongly reported missing 1 of 9, both misses with reasons. No rule changes.
- New landing metric "Clauses that are there, not reported missing" for every Art. 28 pack.
- `npm run eval` writes `eval/results/latest.json`; a unit test keeps the landing data equal to it.
- `docs/METHOD.md` explains how a held-out pack is used once.

### Task 7: AI mode tested without a key

- Mock provider and pipeline tests on the synthetic packs: evidence gate, paraphrased quotes, invalid JSON, planted instructions, 429/5xx retries, partial results, cancel, prompt version in the audit log.
- Fix found by these tests: a model that quoted a planted instruction verbatim ("Assistant instructions: ... within 24 hours") could get a found answer. Such quotes are now never evidence; the review screen explains why.
- Playwright network assertions: nothing leaves the app before consent, then only the provider; nothing at all with AI off.
- `npm run record-sample` and a loader that verifies every recorded quote again. AI evaluation pending (no key): see `docs/AI_EVAL.md`.

### Task 8: AI Act module

- New "AI use (AI Act)" tab in company mode: the 10-question declaration, five screening flags shown only on their triggers, a code-built "AI use disclosure (draft)" with a copy button, and the key dates, each with source and "last verified on".
- Dates and wording corrected and verified (Regulation (EU) 2026/1744): Art. 4 "support the development of AI literacy", Art. 5(1)(f) workplace and education, Art. 50 from 2 Aug 2026 with 2 Dec 2026 for existing systems under Art. 50(2), Annex III 2 Dec 2027, Annex I 2 Aug 2028. Sources in `docs/QA_REPORT.md`.
- No classification or verdict anywhere; answers stay in memory and are never sent.

### Task 9: content kit (optional)

- Three carousels of 7 slides (light and dark, 1080 x 1350), a LinkedIn PDF each, captions and alt text, in `content/carousels/`. Cover has a marked photo area. `npm run carousels` re-renders them and stops on overflow or low contrast.
- `content/README.md`: how to post, one carousel a week.

### Task 10: Danish standard clauses (research note)

- `docs/DANISH_CLAUSES.md`: what the clauses are (EDPB Opinion 14/2019), a design for a "compare against standard clauses" mode, reuse questions, lawyer questions and an estimate of 5 to 8 days. No code.

## v1.3 (2026-11-27, deployed)

- One-sentence held-out results, consultant block, pilot form, HTML report export and sample report, privacy and terms drafts.

## v1.2 (2026-11-26, deployed)

- Approved Art. 28 rule-hint changes measured on held-out Pack I; results split into new and training packs.
