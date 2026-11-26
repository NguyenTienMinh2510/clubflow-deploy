# C3 verification and route handoff — Pham Nhut Anh (24127014)

Date: 2026-11-25. Issue #32. Source: a0a3c75 plus this follow-up commit. Candidate imports the exact page/CSS and adds temporary routes; no production shared router edits.

## Actual verification

Candidate build/lint passed with only the three pre-existing warnings. Used merged A3/M4 real HTTP.
- C3 editor 360/768/1280 no overflow, standalone controls >=44px
- Publish local validation blocks request, indexed quota error remains after editing another field
- real Draft/unsaved Preview do not publish; real Publish updates public campaign
- dynamic new position gets persisted ID; removal succeeds only when unreferenced; protected deletion 409 preserves input and server state
- injected contract-shaped 400 maps indexed fields, preserves values and unrelated errors
- Close requires confirmation; cancel sends no request; success/reload is read-only
- isolated no-application fixture: stale snapshot 409, explicit refresh retains edits, explicit retry publishes 200
- C3 slow initial state
- C3 error initial state and one GET per Retry
- C3 empty initial state

The 400 mapping probe is an injected contract-shaped response, not a backend error reproduced with a valid request. The stale-snapshot case uses a separate no-application fixture, without changing production data.

## Integration handoff — pending

| Path | Role | Step | Endpoints |
|---|---|---|---|
| /executive/campaign | executive | C3, seeded published campaign selector | GET /api/campaigns then selected Executive detail |
| /executive/campaigns/:campaignId/edit | executive | C3, including saved unpublished draft | GET /api/executive/campaigns/:campaignId; PUT draft; POST preview/publish/close-applications |

Minh must register routes using RequireRole(executive), link from Executive navigation and update FRONTEND Routes, or grant narrow scope for those exact edits. C3 links to proposed /executive/campaigns/:campaignId/interview-setup; register it with C4. No new API is required.

Keep Draft until real shared routing and acceptance are verified. Candidate checks do not prove production-route availability or the complete C1–C11 flow.

## Registered routes and review fix — 2026-11-26

Minh's production route registration was fast-forwarded from 6bfef04; current main ae8486a (integrated S3 + merged C4) was merged without changing shared route semantics. The earlier routing-pending section describes the original candidate only. Current C3 routes and FRONTEND rows are present.

Regression evidence/c3/close-after-draft.cjs first failed on d13978a with Close counts [0,0] after Save/reload, expected [1,1]. The fix gates Close on authoritative acceptingApplications rather than working-draft status. The unchanged regression then passed on the rebuilt registered preview: Save Draft -> reload -> Close; public name, draft name, closesAt and complete application response preserved; reload is read-only. The script starts a fresh actual mock, uses real auth/API and requires an existing Playwright runtime through PLAYWRIGHT_MODULE, with optional CHROME_BIN/PREVIEW_URL. No app dependency or route adapter was added.

Repeated C3 browser suite on registered routes passes 360/768/1280, local/indexed errors, Draft/Preview/Publish, dynamic positions/protected deletion, Close/cancel, slow/error/empty and Retry. Injected 400 and isolated no-application stale-setup cases remain explicitly scoped. C3 Open Interview Setup reaches the actual registered C4 screen and survives reload. Build/lint pass with three existing warnings.

Fresh actual integrated server, unchanged seed and lecturer checker (standard mode): 146/146, 33/33 endpoint coverage, exit 0. This is API integration PASS, not a complete browser C1–C11 claim. C5 routes exist in unmerged PR #79 and will be tested with C1 separately.

## Exact main verification — 2026-11-26

PR #76 merged as 7d1ee20. A clean detached worktree at exactly that main SHA passed npm ci/build/lint (three existing warnings), the committed close-after-draft browser regression, and registered C3->C4 navigation/reload at 360/768/1280. No temporary route adapter or seed override was used. This closes #32's merge step; independent X3/full-flow acceptance remains separate.
