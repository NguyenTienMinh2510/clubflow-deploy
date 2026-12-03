# Anh's delivery-plan execution — 3 December 2026

The user requested implementation of the PA4/PA5 delivery plan, then explicitly limited edits to Anh's scope. No Minh/Son implementation, shared configuration, contract, mock, schema or existing test was edited. Existing fixes were verified as Anh's assigned PR reviewer. No final submission or human walkthrough is claimed.

## Completed checks

| Check | Checkout | Result |
|---|---|---|
| Full local backend HTTP suite | ca4b04c, the current C1/C3/C4 verification branch | 55/55, zero skip/fail; 121.83 seconds |
| Strict campaign contract, fresh seed | #140 at 706b7fd | 32/32; zero failures |
| Strict setup contract, separate fresh seed | #141 at a88e2b1 | 32/32; zero failures |
| Results regression/permissions/publication | #150 at 267f941 | 5/5; format:check and lint pass |
| Seed idempotence and actual CV size | #152 at 7626797 | 8/8; format:check and lint pass |
| Confirmation and APP_TODAY | #153 at 87b4c2b | 6/6; format:check and lint pass |
| Session helper regressions | #151 at 81385a7 | 3/3; build and lint pass with three existing lint warnings and the bundle-size warning |
| Production browser: expiry, wrong password, protected return | #151 frontend; #140 backend at 706b7fd | Pass at 360/768/1280; no horizontal overflow or page errors |
| Real old-token 401 after successful new login | Same frontend/backend | New token retained; editor stays open; zero page errors |

The browser race rotates the actual API signing secret and delays delivery of the unchanged real 401. It does not fabricate a response. All three sign-in screenshots were visually inspected. The browser evidence JSON records exact heads, viewport measurements and the build index hash. The full local suite is separate from the targeted PR-head checks; none is a combined final-main acceptance run.

`results-tests.txt`, `seed-tests.txt` and `schedule-tests.txt` contain targeted suite output; their format checks passed before the captured test output. The full-suite and session-unit totals were observed through tool output and are recorded here, not represented as complete raw logs. Strict checker receipts and original checker JSON/output are under `strict02/` and `strict03/`. `session/` contains this run's browser results and screenshots.

## GitHub actions completed

Anh submitted approvals for [#150](https://github.com/NguyenTienMinh2510/clubflow/pull/150), [#151](https://github.com/NguyenTienMinh2510/clubflow/pull/151), [#152](https://github.com/NguyenTienMinh2510/clubflow/pull/152), and [#153](https://github.com/NguyenTienMinh2510/clubflow/pull/153) after reading their diffs and running the checks above. The former results/session findings are resolved at those heads. Their authors remain responsible for merging them.

Anh requested changes on [#154](https://github.com/NguyenTienMinh2510/clubflow/pull/154): Incidents 6/7 incorrectly describe the Codex/Playwright reproductions as human review. The owner must correct that provenance. Anh approved rubric-only [#155](https://github.com/NguyenTienMinh2510/clubflow/pull/155) after rendering its 12-page PDF and inspecting the first page plus full contact sheet; no lecturer file was edited and no independent Classroom-byte comparison was claimed.

## Remaining tasks and dependencies

| Owner | Next task | Gate |
|---|---|---|
| Son | Re-review #140 at its corrected head | Remove the outstanding changes-requested review after acceptance; reviewer request already exists |
| Anh | Integrate owned #140/#141/#142/#143/#144/#147 | Respect the dependency chain; do not bypass #140 through a stacked approved PR. #142–#144 currently have conflicts; obtain Minh's guidance before resolving them |
| Anh / Minh | Resolve the pre-existing #130 preparation/hook blocker | Keep its requested changes visible; do not claim the prep artifact is already on main |
| Son | Implement #103–#111 applications/security/assessment work; verify #112 | Routes 04/06, CV permissions, applicant result projection and real-API screens |
| Minh | Merge reviewed shared fixes and finish #121/#122 integration | All APIs and C1–C11 on integrated main, persistence after restart |
| Anh | Run #101 cross-check of Son's implementation | Wait for integrated routes 04/06; current main lacks them |
| Anh | Supply #102 personal PA5/R1 evidence | Latest R1 contribution is updated in brief/pa4/BACKEND-R1-24127014.md; final-main acceptance remains pending |
| Minh | Repair Windows hook-test shell discovery; assemble shared submission documents | Outside Anh's edit scope; three hook tests previously fail when sh is not on PATH |
| Minh | Correct #154 detector provenance | Replace the two human-review claims with the actual AI-assisted tools and evidence |
| Team | Complete #113/#123 cross-checks, dossier and clean offline rehearsal | Independent evidence; no invented red runs or retrospective history |
| Minh / submitting student | PA4/PA5 tags, archives and submission | Only after integrated acceptance; target 7 December before 18:00 UTC+7, official deadline 22:00 |

The next-steps helper suggests merging #141/#147 based on their individual approval/CI state. That does not account for their inclusion of the blocked campaign implementation; these merges were deliberately left pending rather than bypassing the outstanding review. No main branch or release tag was changed.

## Replay

Both runners reseed a database. Use an isolated PostgreSQL database per runner, with uploads outside this evidence directory. Set `DATABASE_URL`, `REVIEW_OUTPUT`, and `REVIEW_UPLOAD_DIR` externally; no credential file is committed. Dependencies and Chrome must already be installed.

- Run `strict-recheck.mjs 02-campaigns.md` from checkout 706b7fd, and separately `strict-recheck.mjs 03-interview-setup.md` from checkout a88e2b1. They invoke the unmodified lecturer checker with `--strict-values`.
- For `session-recheck.mjs`, also set `REVIEW_FRONTEND` to checkout 81385a7 and `REVIEW_BACKEND` to checkout 706b7fd. Build the frontend first. The runner uses this machine's existing Playwright/Chrome paths; adapt them on another machine.

The recorded run originally wrote seeded sample PDFs into per-run upload subdirectories. Only those three generated sample files were removed from evidence, and replay now requires an external upload directory. No uploaded file is included. An attempted runner-generation command used an unavailable `python` executable; it was corrected to Node before any browser check. This was a tooling error, not an application defect.
