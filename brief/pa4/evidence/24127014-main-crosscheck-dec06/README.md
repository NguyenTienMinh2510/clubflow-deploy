# Integrated-main X1 checkpoint and assigned reviews

Date: 6 December 2026 (UTC+7). AI-assisted checks by Anh using Codex desktop; no student-run manual walkthrough is claimed.

## Main integration

Owned PR #162 merged as `98a0f08f7b71429b8e435dec3635db2b971defff`; main CI run47604910123 passed. Owned PR #183 was refreshed by merging main as `a62418ed573cd3584caf3e9eca6c7b674d767669`, preserving both personal log/prompt histories, then merged as `c8e22c4aa15e3c21335a37ed4d7a6e84af23b05d`. See main-ci.json for its actual CI result. Both were approved and green before author merge. The local #183 branch remains attached to its existing worktree; GitHub merged successfully even though local branch deletion was refused. An earlier merge attempt used an incorrect head pin and was rejected; the successful command used the exact SHA returned by GitHub.

`git diff --name-only 98a0f08 c8e22c4 -- server client docs/api mock` is empty. This equivalence does not mean the probe was rerun at c8e22c4.

## Actual-main applications cross-check

`x1-main.mjs` is the exact executed independent probe; `x1-main-results.json` records 20 passing grouped checks on main98a0f08. The first source comment was inherited from the candidate probe; the JSON flags and this dated receipt identify the actual integrated-main run. It uses real Express HTTP, PostgreSQL17 database x1_main_dec06 and dedicated uploads, not production/demo data. No route, existing test, contract, schema or seed source changed.

Four invalid submissions compare every column of applications/application_windows and SHA256 of dedicated upload files before/after refusal. Other checks cover duplicates, 300-word success, separate positions, token-owned identity, server-generated upload names, a real Submitted-to-Shortlisted transition on a newly submitted studentB pair, note/application isolation and closed-intake refusal. A01's seeded same-target retry is labelled separately. Confirmed CV permission/notes controls use API screening/Close/setup/Generate/Confirm after a fresh seed, without SQL state mutation.

Limits: S4 denial checks are status-only; snapshots cover the two named tables/uploads, not every DB table. Assessment is not integrated or tested here. No full S4, full C1–C11, final #101 acceptance or human-authorship claim. Issue #101 stays open.

Replay requires Node and installed existing server dependencies, an isolated PostgreSQL17 DB, DATABASE_URL/JWT_SECRET/UPLOAD_DIR, REVIEW_BACKEND (checkout path), REVIEW_HEAD (exact Git SHA), REVIEW_OUTPUT (receipt path). Seed that disposable DB with `node src/seed.js` in server using the same env, then `node x1-main.mjs`. Never point this probe at shared/demo data; it reseeds during the run.

## PR #184: targeted UI review

Frontend exact1502c7985c3becfbbf1ec695f70b8edd323d16f5 with backend main98a0f08; production client build passed (existing large-chunk warning). `ui184-check.mjs` runs real API generation and a conflicting A02 update on isolated ui184_dec06 DB/uploads, then visits C8/C9 directly at360/768/1280. Six checks passed, zero pageerrors; all six screenshots were inspected. The table scrolls inside its focusable wrapper, no page overflow, whole HH:MM fragments stay on one line, reason width>=256px, and footer no longer says PA3/mock API. Screenshots are taken after horizontal scrollLeft=160, so narrow screenshots deliberately show a scrolled portion of the table.

The first runner incorrectly assumed the UI had `<time>` elements; its failure is preserved in ui184/first-runner-selector-failure.json. Only the runner selector was corrected to read text nodes; this was not a product defect or app fix. ui184/results.json and six PNGs are the successful rerun. This is a Draft/Conflict/Unassigned render review, not C2 login coverage or every schedule action/state. Seeded login is obtained through HTTP and injected into browser storage.

Replay additionally requires the existing Vite/Playwright installations and Chrome; the exact runner retains this machine's runtime paths. Set REVIEW_FRONTEND to the built exact184 checkout, REVIEW_BACKEND, REVIEW_OUTPUT (directory), REVIEW_UPLOAD_DIR, DATABASE_URL and JWT_SECRET. It reseeds its dedicated DB and starts/stops only its own API/browser/preview processes. Existing manual demo services were left alone.

## PR #185: HARNESS review

Read HARNESS and the associated personal-record diff at exact39d175598c54dfa18d573e788a12e3d83ded66a2. Requested changes to the Test gate's blanket classification of 18 red CI runs as tests committed before code. Independently read failed run47311223309 at1503e83:83/84, with the sole failure the pending human-assertion placeholder, despite route04 implementation already present. The requested correction is to classify expected pre-implementation red separately from placeholder/regression failures and state the count's scope/cutoff. This is a concrete counterexample, not a claim to have audited every historical CI run. The document already discloses the rebuilt chronology and pending lecturer/manual/final evidence; no historical approval or manual execution was invented.

Review bodies and GitHub receipts are included. Approved #184 only; requested changes #185. Neither teammate PR was merged or directly edited.
