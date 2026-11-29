# X1 completion — Pham Nhut Anh (24127014)

Date: 29 November 2026 (UTC+7). Issue #48; evidence PR #84.
Tested actual main: **282a47903ea9536577c99297134c77cf8472c91d**, after C1 #75, C7 #80 and C10 #81 merged.

**Runtime X1 checks are complete, with no remaining product finding in the tested scope.** Evidence/personal records still require peer approval and merge through #84. This report does not mark Minh's X3, packaging, scoring or submission complete.

## Environment and provenance

A fresh detached checkout at the tested SHA ran npm ci, production build and lint. Build succeeded with a >500 kB chunk warning; lint retained the three existing shared warnings. No application source, shared configuration, API contract, mock, seed or lecturer tool was changed. App browsers used actual registered production routes and blocked non-localhost network. W3C validation used a separate browser with external access enabled.

The own browser runners start fresh actual mock processes on available ports and forward API request bodies unchanged. The corrected runner waits for intercepted API work to settle before measuring resource counts or completed actions. All four demo accounts sign in through the real UI in the lifecycle run. Supplemental concurrency/transport checks use clearly separated API preparation and injected failures; they are not substituted for the UI lifecycle.

Evidence index: [summary](evidence/x1/final-2026-11-29/summary.json). Reproducible own runners: [C7/C10 and UI lifecycle](evidence/x1/c7-c10-check.cjs), [recovery probes](evidence/x1/recovery-check.cjs). Run from the pinned checkout with its built preview, existing PLAYWRIGHT_MODULE, optional CHROME_BIN/PREVIEW_URL and OUT_DIR outside the repository. CHECK_FILTER selects targeted reruns. No project package is added.

## Independent acceptance results

Nine own check groups passed across the original passing groups and targeted corrected reruns. The existing C10 production runner was also independently executed on this exact main and passed eight groups, including the fresh original contract checker. It is identified as an author-supplied suite, not presented as newly authored independent tests.

| Checklist area | Actual observation |
|---|---|
| History | First S4/S5/S6 UI commits 049e107, 390fb1c and 293f4a6 are ancestors of tested main. Their parents already contain the relevant contract, S3 module and invoked mock registration. Exact records are in history.json. |
| C5/C6 continuity | Earlier independent X1 on main 64df289 remains historical evidence. Their owned implementation is unchanged by the later C7/C10/C1 merges. Actual final-main C1 verification and the complete UI run revisit submission, list/detail and independent application results; no candidate adapter is used. |
| C7 reads/counts | Fresh navigation loads one campaign, list, statistics and schedule resource. Displayed statistics equal API values. Pagination reaches A12, debounced search sends one list request, and position/status/sort parameters drive the CSV request. Downloaded CSV equals the authenticated filtered endpoint and excludes pagination. |
| C7 form/privacy | A 2,001-character note is rejected before PATCH. Saving a valid note does not expose it through Applicant detail. Protected CV loads through the authenticated helper. Escape closes the drawer and returns focus to View A01. Double Shortlist sends one screening PATCH; A02 remains unchanged. |
| C7 error/lock | An explicitly injected 400 maps its note error and retains entered text. Actual concurrent schedule Confirm makes a stale save return 409; Refresh application preserves the unsaved note and makes writes read-only. This is distinct from the normal UI lifecycle. |
| C10 scope/prerequisites | Before Confirm, the list explicitly says no assigned Confirmed interviews; direct unconfirmed detail displays an error rather than a blank screen. After Confirm, each real interviewer sees its assignments; opening the other interview is denied. Merely having an interviewer role does not expose all applications. |
| C10 form/recovery | Production regressions reject numeric badInput 1e for every optional score before POST, retain the comment and allow genuinely blank optional scores. A saved POST whose response is 502 or malformed JSON reconciles before another POST. The extra independent probe combines saved POST/502 with first GET/503: draft stays, Submit remains disabled and Check saved assessment recovers the one existing record. |
| Layout/semantics | C7 list/drawer and C10 list/form open directly and after reload at 360/768/1280; no page overflow, one h1, standalone controls >=44 px. The C7 drawer occupies its own region instead of overlaying the list. Mobile screenshot inspection confirms stacked content and an independently scrollable wide table. Focus restoration is checked. |
| Modes/access | C7/C10 normal, slow/loading, error/Retry without document reload, and empty states pass. C7 empty counts are all zero. Six wrong-role route pairs return to the signed-in role's home. |
| Rendered HTML | W3C browser uploads of C7, C7 locked-note, C10 list/form, C10 recovered assessment and C10 saved assessment each report 0 errors and 0 warnings. Rendered documents, result text and screenshots are retained. Earlier C5/C6 validation is recorded separately. |
| Fresh contracts | Unchanged lecturer checker on a separately fresh normal mock: 146/146 examples, 33/33 endpoints, exit 0. Request and checker logs are retained under production-c10. |

## Complete actual-main UI lifecycle

A separate fresh mock and the same actual production build were used. Every business mutation below was performed through the UI; API reads only supplied independent assertions.

1. C1/C2: public Apply -> real Student A sign-in -> C5, keeping campaign and position context.
2. C5/C6: submit a real PDF for Events, receive A13, and see three own applications without replacing A01/A02.
3. C3/C4: real Executive sign-in; Save Draft, Preview, Publish, then follow the editor's Interview Setup link and save extended interviewer availability.
4. C7: shortlist A12, reject A13 and save an internal A01 note. Close intake in C3; public C1 no longer offers Apply.
5. C8/C9: Generate Draft creates nine rows; confirm through UI and reload the read-only schedule. C7 writes are locked after confirmation.
6. C10: real int-content and int-comms sign-ins, assigned list/detail, protected CV download, one real assessment POST each and persisted submitted state after reload. Download bytes match each authenticated application CV endpoint.
7. C11: early publication without decisions is rejected. Record A01 Pass and other rows Fail through the Executive UI, publish once, then verify A01 Pass and A02 Fail separately and exactly two applicant notification articles. A02 remains Fail despite the interviewer's Pass recommendation. The Applicant UI does not reveal the private note.

This is a successful end-to-end UI traversal, not a claim that every possible conflict or business permutation has been exhausted. Minh retains independent X3 and the final team acceptance/submission responsibilities.

## Corrections and evidence integrity

The initial request-count window included the departing page; blank-page separation and explicit intercepted-request settling produced exactly one request per resource. A datetime-local fill with seconds was rejected by the browser helper; minute precision was accepted. An early row assertion ran before the intercepted Generate response finished. Cleanup initially stopped the server before pending browser work; contexts now close first. A PDF assertion incorrectly compared a padded seeded application CV with the 695-byte template; the final comparison uses the authenticated application CV bytes and Buffer.equals. A notification selector was corrected to the actual article markup. No product implementation changed for these harness corrections.

Raw original failures remain in independent/results.json and corrected/results.json. Passing counts, recovery and full UI runs are stored separately; summary.json points to their exact provenance. The portable runners contain the corrected assertions and metadata. Raw HTML whitespace is preserved as validated; it is an intentional evidence exception to diff whitespace checks.

## Handoff

C1 #31 is closed after approved merge #75 and own final-main verification. X1 runtime checklist is complete; #84 carries the English evidence, exact prompt and append-only personal log updates for peer review. Keep #48 open until the evidence PR merges. Minh should update the shared hand-in draft #83 from the final main/personal records, complete X3 #50 on main, then finalize the assessment/build/archive and submission before 30 November 22:00 UTC+7. PA4/PA5 preparation #58 follows PA3 submission and is due 1 December 22:00.
