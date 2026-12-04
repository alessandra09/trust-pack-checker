# SPRINT4: From free tool to a paid review service (first 3 paying cases)

Written 4 Dec 2026. Same rules as SPRINT2.md section 1 and SPRINT3.md section 1 (autonomy, no analytics, no third-party scripts, honesty rules, branch per task, `npm run verify` green, merge after CI). NO public deploy without the owner's explicit "yes".

## 0. Why this sprint

The tool works. Nobody has paid yet. The goal now is the shortest path to three paid reviews, with real case studies. Do not build new analysis features in this sprint. Everything here is about making the offer clear, safe and easy to buy.

## 1. Decisions already made (do not re-ask)

- Offers (prices are hypotheses, shown as "from"): DPA Review from EUR 149 per document (report within 48 hours); Batch of 10 from EUR 590; DPA Readiness check for SaaS vendors from EUR 199.
- The reviewer is the owner, using the tool and checking the result herself. Never present the output as fully automatic.
- Every paid offer carries: "Checklist-based review. Not legal advice. Not a certification." No words: compliant, certified, safe, guaranteed, approved.
- No claims of time saved or accuracy beyond the published, measured numbers with their N. No testimonials, logos, client names or case numbers unless real and approved in writing.
- Payment: by invoice from the owner's FOP, sent after the request is confirmed. No payment widgets, no third-party scripts.
- Contact: oleksandrahordieieva+pilot@gmail.com.

## 2. Safety switch (do first)

Add a build flag `PAID_OFFERS_VISIBLE` (default `false`). All paid-offer UI, pricing text and links in this sprint appear only when it is `true`. With `false` the site stays exactly as it is now (free tool plus free pilot). The owner flips it after the lawyer review of terms and her "yes". Test both states.

## 3. Tasks (in order, with acceptance criteria)

### Task 1. Request-a-review page (`/review`)

Plain, calm, same design system as DESIGN2.md. Sections: (a) what you get, in three lines; (b) the three offers as cards with "from" prices, turnaround and who each is for; (c) how it works in four steps (send the document by a way you choose; owner runs the tool and checks every finding against the document; you get a report with quotes, pages and what to ask the vendor; invoice after delivery, no payment before you accept the scope); (d) "What stays private": the analysis runs in the browser on the owner's computer, the file is not uploaded to any server; documents sent for review are used only for that review and deleted after delivery unless the client asks otherwise (owner to confirm this policy, put it in `docs/OWNER_TODO.md` as a question and show it on the page only after confirmed); (e) FAQ: what it is not (not legal advice, not a certification), what formats (PDF, DOCX), languages, what happens with unreadable files; (f) one primary button "Request a review" that opens a `mailto:` with a prefilled subject and body asking for: company, document type, number of documents, deadline.
Acceptance: only one primary button per viewport; no price without the "from" wording; all disclaimers present; axe clean; Lighthouse 96/100/100 held; flag off hides it completely.

### Task 2. Sample report

Create a full sample report from a clearly labelled synthetic DPA (reuse one from `eval/fixtures`): HTML page `/sample-report` plus downloadable HTML file. It must show exactly what a client gets: summary table, each finding with quote and page, "What to ask for" text (from SPRINT3 Task 1 if merged; otherwise a plain list), the line "Reviewed by Oleksandra Hordieieva using Trust Pack Checker", the disclaimer block, and the date. Label every page "Synthetic sample, not a real client".
Acceptance: report content equals what the tool exports; no forbidden words; link from the landing page and `/review`.

### Task 3. Case study module (hidden until real)

Create `src/data/cases.json` (empty array) and a `/cases` page generated from it. A case has: id, anonymised client type, number of documents, tool run time (measured), owner review time (measured, minutes), two to three findings with quote and page (only if the client approved), what the client did next, one quote with name and role (only with written permission), `permissionRef` (text note, not stored publicly), date. The page and its navigation link render only if at least one case exists with `approved: true`. No placeholders.
Add `docs/pilot-kit/CASE_TEMPLATE.md`: a fill-in template and the permission wording to send to the client by email ("May I quote the following, with or without your name?").
Acceptance: with the empty file nothing about cases appears anywhere; unit test for both states; schema validation of `cases.json`.

### Task 4. Terms and privacy for paid reviews

Draft (in `docs/legal-drafts/`, not published) a short terms text: scope, what the review is and is not, limits of liability (marked "TO BE REVIEWED BY A LAWYER"), confidentiality, retention and deletion of client documents, invoicing and refund policy placeholders for the owner to fill. Do not publish anything legal on the site in this sprint; publish only after the owner confirms in `docs/OWNER_TODO.md`.
Acceptance: files exist; `OWNER_TODO.md` lists exact questions (retention days, refund policy, lawyer sign-off on the 20 rules).

### Task 5. Pilot kit and tracker update

Update `docs/pilot-kit`: a one-page offer sheet (PDF-ready HTML) for sending to consultants; a reply template for "how much?" ("Pilot is free for the first documents; paid reviews start from EUR 149 per document, ask for a quote"); a tracker with columns: date, contact, segment (DPO consultant, small law firm, SaaS vendor, B2B buyer), documents, tool time (s), owner review time (min), outcome, paid (Y/N), amount, case permission (Y/N). Add an invoice template (FOP, EUR or USD, fields marked for the owner to fill; no tax advice).
Acceptance: files present; no forbidden words; no claims of savings.

### Task 6. Landing page changes (only when the flag is on)

Add under the hero one text link "Paid reviews" to `/review`. Update the "What it costs" block: tool free; pilot reviews free in exchange for feedback and written permission to quote; paid reviews from EUR 149 per document. Keep the single primary button rule.
Acceptance: flag off equals current page; flag on shows the changes; snapshot tests for both.

### Task 7. Quality and docs

Link check, spellcheck, axe, Lighthouse, screenshots at 360, 768, 1280 in `docs/design/`. Update README, CHANGELOG, `docs/QA_REPORT.md` for tasks 1 to 6, and `docs/OWNER_TODO.md`.

### Task 8. Offer page for SaaS and IT outsourcing teams that sell to the EU (`/eu-deals`, behind the same flag)

Audience: founders, CEOs and COOs of Ukrainian and other non-EU SaaS or IT outsourcing companies whose EU clients ask for a DPA, a sub-processor list or a security questionnaire before signing. Language: English page; the owner may add a Ukrainian version later (do not machine-translate legal text).
Content: (a) one-sentence problem: "Your EU client's procurement team is waiting for your data protection paperwork." (b) The offer "Procurement Readiness Pack", fixed scope, delivered in 3 to 5 working days, from a stated price (owner sets; default text "from USD 250 for the first pilot clients, then from USD 400"): 1. check of your DPA (or the client's DPA) against Art. 28 with a quote and page for every finding, and what to ask for; 2. a starter Record of Processing Activities from information you provide; 3. a sub-processor register template filled with what you provide; 4. a structured answer bank for security questionnaires, built ONLY from facts and documents you give us, with every gap marked "to be confirmed by your technical team". (c) "What this is not": not legal advice, not a certification, not a security audit, no statement about your technical controls that you have not supplied. (d) How it works in four steps and what we need from you. (e) One primary button "Request a pilot" (mailto with prefilled subject). (f) Sample pack page using synthetic data, clearly labelled.
Honesty rules: no "verified", "compliant", "certified", "guaranteed"; no claim about security expertise; no client names or case numbers until real and approved.
Acceptance: hidden when the flag is off; one primary button per viewport; axe clean; Lighthouse held; sample pack content equals what a client would receive; forbidden-word test passes.

## 4. Stop conditions and final report

Stop and ask only for: a new dependency, a legal wording decision, or a failing check you cannot fix in two attempts. Final report (maximum 20 lines): what shipped per task (one line each), Lighthouse scores, what is behind the flag, blockers, and what the owner must do (maximum five items). Do not deploy until the owner says yes.
