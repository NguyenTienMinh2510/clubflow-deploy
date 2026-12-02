# Interview setup checkpoint — 3 December 2026

Test-first commit 5dc7cc9; implementation af6af47; fixture correction b99ac36. Dependencies: campaign #140 and existing main foundation/auth. No schema, seed, dependency, shared error handler or original checker changed.

## Results

- Before routes: five setup tests fail on required successful GET (404 instead of 200); raw red output preserved.
- Initial implemented candidate: 31/32 pass. One assistant-written test moved date/windows but forgot to move interviewer availability. The request was invalid before the 409 lock stage, correctly returning 400. b99ac36 aligns availability with the new date; no assertion is changed, removed or skipped and no API behavior is loosened. The original mistaken fixture stays in history and the unexpected red output is retained. This is not described as an implementation failure or a fabricated CI run.
- Corrected complete suite: 32/32 pass, zero skips. Formatting/lint passed; the corrected file was formatted. Persisted empty room selection survives two separate Node processes without reseeding; room catalogue stays at three; public projection matches canonical setup.
- Fresh independent strict checker: 03 first, 24/32, eight shared 401/403 message mismatches; separately reseeded/restarted 02, 26/32, the existing six shared mismatches. These are incomplete contract acceptance, not PASS. Shared owner Minh has acknowledged responsibility for the common conventions in #140's review.
- Safe catalogue contains only interviewer IDs/names/qualification/availability; empty associations clear SQL rows, while the role catalogue still contains the accounts. Assignment entries with no qualification and no availability carry no association; GET setup derives associations from persisted rows. No second setup snapshot is kept in a draft.

## Review work

Re-reviewed #138 at 9a508ed: the lock-first fix and added regression pass, full suite 33/33. Reviewed #139 at 833f52b: 39/39, shared helper/Confirm transaction approved. Exact review URLs are in reviews-dec03-approvals.json. An exploratory direct-SQL shortlist-to-rejected state was excluded as a finding after checking that contract 04 prohibits that transition; no invented requirement was sent to the author.

R7 helper integration belongs to #98; this checkpoint retains its existing basic confirmed-state check. #97 remains open for peer review and full strict acceptance after the shared fix. Student-authored assertion request remains pending; no Tool: none completion is claimed.
