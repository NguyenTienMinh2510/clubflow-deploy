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
