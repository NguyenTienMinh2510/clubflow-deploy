# C1 verification and routing handoff — Pham Nhut Anh (24127014)

Date: 2026-11-25. Issue #31, PR #75. Source page f07f06d, main/A3 prerequisite 4612ba2.

## Actual verification

npm ci/build/lint passed on a detached candidate. Three existing warnings remain. Candidate changes only add temporary App routes; production shared files are untouched.
- C1 public content 360/768/1280 no overflow, standalone controls >=44px
- anonymous Apply preserves campaign/position through real sign-in to temporary protected C5 adapter
- direct / and /campaign, reload; three API positions and one campaign GET per load; local-only network
- Executive sees account-role explanation instead of an Applicant action
- real Close response controls unavailable Apply actions without browser-clock inference
- C1 slow state
- C1 error state with exactly one GET per Retry
- C1 empty state

Screenshots inspected: [360](evidence/c1/candidate-360.png), [768](evidence/c1/candidate-768.png), [1280](evidence/c1/candidate-1280.png). These show the candidate adapter, not production-route registration.

## Coordinator handoff — pending

| Path | Role | Step | Endpoint / component |
|---|---|---|---|
| / and /campaign | anyone | C1 | GET /api/campaigns; PublicCampaign from client/src/pages/PublicCampaign.jsx |
| /applicant/apply?campaignId=…&positionId=… | applicant | proposed C5 destination | Son must confirm actual route; use RequireRole(applicant) to preserve the attempted URL |

Minh owns App.jsx and FRONTEND Routes. Either commit the two public route entries into the C1 branch or grant exact narrow route-registration scope. Application path is configurable through PublicCampaign.applicationPath, so no mock/contract change is needed when the agreed C5 route differs.

The candidate registers a protected Application handoff placeholder only to test real sign-in and preserved query parameters. It does NOT implement or prove C5. PR stays Draft and issue #31 stays open until real route/C5 integration and acceptance are verified.

## Related checks

Merged A3 source verified again through the real four-mode runner: own 02/03 strict 32/32 each, full 84/146 with S3 still pending. Do not label the complete project PASS.

PR #71 cfa26fd re-review: original A08 error count now 2 -> 1; remaining Interviewer retains ARIA association. Cancelling A01 retains A08 server error; C4 repair then actual PATCH succeeds. Build/lint and three widths pass; approved re-review submitted. Prepared final-04 fixture, not S3 replay.

## Actual registered C1/S4 integration — 2026-11-26

C1 synchronized to 759c492, including coordinator public routes and main ae8486a. S4 a77b584 contains Minh's real ApplicationSubmit/MyApplications/ApplicationDetail routes; its older routing-blocked PR text is stale. PR #79 remains draft/unmerged.

An isolated worktree combined these exact real branches. Temporary App conflicts were resolved by retaining their existing imports/routes; no placeholder or invented screen was introduced, no teammate source was pushed, and unrelated teammate log conflicts were left untouched in that disposable tree. Build/lint pass with three existing warnings. This is a combined-branch test, NOT a claim that S4 is on main.

Actual Chromium checks in evidence/c1/actual-s4-2026-11-26.json: C1 and actual C5 at 360/768/1280, real sign-in return with both IDs, direct reload, real multipart PDF 201 with one POST, original A01/A02 unchanged, actual C6 detail link, account-role handling, server Close state, slow/error/empty and one GET per Retry. Normal seed and actual integrated mock were used; no application-data fixture override.

The first submission probe returned PDF 400 through test forwarding. The harness was corrected to send explicit binary postDataBuffer and explicit PDF file MIME. The unchanged product then passed; no product defect is asserted from that harness failure.

Remaining acceptance: merge/review of real S4 #79 and final C1->C5 verification on main. Keep #75 Draft until that dependency is satisfied. Own public-route registration is complete; do not continue describing App.jsx as unregistered.

## Final branch integration after S4 merge — 2026-11-27

Tested C1 merge commit f10cafd, containing actual main 64df289 and merged S4 #79. Shared routes merged automatically; no placeholder, manual router rewrite or seed override. This supersedes the dependency status above; historical candidate results remain historical.

Production build and lint pass, with the same three pre-existing shared warnings. Chromium against a fresh actual mock, blocking external network: C1 and real C5 at 360/768/1280, no horizontal overflow and standalone controls at least 44 px; Apply -> actual sign-in -> C5 retains campaignId/positionId; reload works; real PDF upload returns 201 with one POST; original A01/A02 unchanged; created application opens real C6. Executive action restriction and server-authoritative Close state pass. Slow/loading, error/one GET per Retry and empty pass. Machine record: evidence/c1/final-s4-2026-11-27.json.

C1 is ready for final peer review. It is not yet on main; post-merge C1/X3 and the complete C1-C11 UI lifecycle remain separate acceptance steps. No contract/mock/tool or product source change was required in this synchronization.

## C1 merged-main acceptance — 2026-11-29

PR #75 was merged with Create a merge commit after Son's exact-head approval of 0d34578; actual main is 282a47903ea9536577c99297134c77cf8472c91d. Issue #31 is closed. Fresh detached checkout: npm ci/build/lint pass; three existing lint warnings and one >500 kB bundle warning remain.

Production Chromium on this exact main, actual fresh mock/unchanged seed: C1 and real C5 at 360/768/1280, no horizontal overflow and standalone controls >=44px; actual Apply -> sign-in -> C5 retains campaign/position IDs; reload, one PDF POST/201, A01/A02 unchanged, actual C6 detail; Executive restriction, authoritative Close and slow/error/empty/one GET per Retry pass. Record: evidence/c1/main-2026-11-29.json. No routing adapter, application fixture or API/source change. Minh's independent X3/final group acceptance remains a separate responsibility.
