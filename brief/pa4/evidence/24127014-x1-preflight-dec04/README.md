# X1 Applications cross-check preparation — 4 December 2026

**Candidate-only, AI-assisted: not final-main acceptance and not a human contribution.**

The user asked to execute the remaining-task plan while retaining Anh's edit scope. Son's Applications API is PR #160 at `1503e839c3a8bdcfbcd96f5dd6208a91df169b0d`. Its CI currently reports 83/84 because a designated human assertion remains unfinished. This probe neither edits that test nor removes its guard. Son must still write his own assertion; these assistant-authored checks do not count as that work.

## What ran

`preflight.mjs` uses the existing test helper for fresh seed, signed seeded-user tokens and a real Express listener on a free port, then sends real HTTP requests against a dedicated PostgreSQL17 database. Application/schedule/setup changes use the public APIs, not SQL fixture edits. A separate seed resets the scenario before the Confirmed-CV phase. Uploads live in a dedicated directory outside Git. No production source, contract, existing test or dependency changed.

`results.json` records **20 passing grouped checks** on that exact candidate head:

- R2/S5: disguised HTML, a file above5MB, a301-word statement and foreign availability are refused with field errors and unchanged application/file state.
- R2/R3/S4/S5: a300-word valid submission succeeds; token-owned identity defeats forged multipart profile/role fields; a path-like filename is stored under a server filename; duplicates store no extra file; another position is allowed.
- R4: a real Submitted→Shortlisted transition on one newly created studentB application leaves that applicant's other new application unchanged. The named A01→A02 check is explicitly only an idempotent control because seed A01 is already Shortlisted; no fake SQL transition was introduced.
- R4/S4: changing A01's private note preserves A02 and does not expose the note in applicant detail. StudentB cannot read A01/detail/CV; anonymous CV access is401; an unassigned interviewer cannot read A01's CV; applicants cannot screen or edit notes.
- R2: closed intake rejects a new nonduplicate application.
- S4/S5/R7: after fresh seed, actual screening/Close/setup/Generate/Confirm API calls build a Confirmed schedule. Its assigned interviewer receives real PDF bytes; the other interviewer remains denied; notes are locked with409.

The first runner attempt omitted the Executive list's required campaign query and received400 before any case ran. The runner was corrected to request `campaignId=sab-2026&pageSize=50`, then rerun from fresh seed. This was a runner mistake, not a product defect; no server/contract/test was changed to accommodate it.

## What is still missing

This is preparation for issue #101, not completion of it. After #160 is green, reviewed by Minh and author-merged, rerun on the exact integrated main head. Route06/assessment ownership and the entire S4 matrix, full C1–C11 UI integration, exact5MB acceptance boundary and the full contract sequence are not claimed here. Neither are human/manual student execution or final submission readiness.

## Replay

Set `REVIEW_BACKEND` to the checkout under test, `REVIEW_HEAD` to its exact commit, `REVIEW_OUTPUT` to a JSON output path, and supply `DATABASE_URL`, `JWT_SECRET`, `UPLOAD_DIR` externally. The database must be disposable: the helper reseeds it, and the probe intentionally creates/reviews applications and confirms schedules. Point uploads to a fresh dedicated directory outside Git. Run `node preflight.mjs`; errors produce a nonzero exit and a receipt marked incomplete. No token or connection credential is logged in the receipt.

## Review correction — 5 December 2026

Son correctly noted that the original four refusal cases compared only application IDs and filenames. That did not prove the broader state-invariance wording: row contents, window links or existing file bytes could change undetected. The original receipt is preserved as `results-dec04.json`; it is not relabelled as stronger evidence.

The four R2/S5 refusal cases now snapshot **all columns of every applications row and every application_windows row**, in stable key order, plus the name and **SHA-256 of every file in the flat dedicated upload directory**, immediately before each request. The complete snapshots are compared after each refusal, so changed notes/statements/availability links and overwritten existing files fail the probe. `results.json` is the fresh replay of this strengthened runner and declares its exact snapshot coverage. No production/test/contract/seed change was needed. The database is dedicated, requests are sequential and no other actor writes during the snapshots.

This is invariance of those two relations and upload files, not a blanket claim about every table or resource. The separate S4-denial loop still proves response statuses only; it does not claim full state invariance for denied requests. Full assessment coverage and final-main acceptance remain pending exactly as described above.
