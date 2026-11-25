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
