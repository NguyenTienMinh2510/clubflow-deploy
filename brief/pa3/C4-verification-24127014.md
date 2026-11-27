# C4 verification and routing handoff — Pham Nhut Anh (24127014)

Date: 2026-11-25. Issue #33. Source e3d9eda plus the accessible group-error association in this commit. Candidate build/lint pass with only the three existing warnings. Production shared router is untouched.

## Actual browser/API checks

- C4 editor 360/768/1280 no overflow, standalone controls >=44px
- one GET per resource, first-application date/windows readonly, availability validation blocks write and updates after first submit
- injected 400 maps slot/indexed availability fields, retaining values and unrelated errors
- real save has one PUT/no reload, [] selection persists/catalogue intact, 15-minute setting consumed by Generate, draft rejects room replacement without mutation/input loss and accepts availability extension
- real Confirmed state disables settings/save and remains readonly after direct reload
- isolated no-application fixture permits dynamic window with stable saved ID; public GET immediately uses canonical +07 setup
- isolated unpublished campaign uses saved Executive position catalogue after public 404
- C4 slow initial state
- C4 error initial state and one GET per failed resource on Retry
- C4 empty initial state

The 400 mapping probe is injected and validates client behavior only. Separate final-04, no-application and unpublished fixtures use copied seed data with the same real server/module; no production reset endpoint or fixture change is committed. Initial modes and failures are not evidence that every mutation was repeated in every mode.

## Shared integration — pending

| Path | Role | Step | Endpoints |
|---|---|---|---|
| /executive/campaigns/:campaignId/interview-setup | executive | C4 | GET Executive/public detail, setup/interviewers/rooms; PUT setup |

Register InterviewSetup from client/src/pages/InterviewSetup.jsx using RequireRole(executive); link from C3 and Executive navigation; update FRONTEND Routes. Optional /executive/interview-setup can render the same component with the published single-campaign selector. Minh owns these shared edits or must grant exact narrow scope.

Published detail selects the catalogue. Only an actual public 404 with successful Executive detail falls back to the saved initial draft. Other failures remain visible. No draft/published catalogue union or fake interviewer/room is used.

C4 remains Draft/pending production route integration and peer review. Candidate success does not close #33, X3, S3 or the complete C1–C11 acceptance.

## Assignment follow-up

Actual C4 UI against a fresh normal backend: qualify int-content for p-comms and save; remove int-comms and save; re-add int-comms, select p-comms, enter availability and save. GET setup confirmed each qualification/removal and canonical +07 availability. This is an actual producer API check, not an injected response.

## Merged and verified — 2026-11-26

Approved PR #77 head 3c11cd7 merged as ae8486a. Registered C4 routes/FRONTEND entries are on main; the original pending-routing text is historical. The unchanged C4 source was retested in the registered C3/main build without any route adapter: direct/reload at three widths, one GET per resource, save without reload, empty rooms/duration/draft locks/extension, Confirmed readonly and four initial modes pass. Prepared fixture and injected-mapping limits remain as previously stated. C3's actual Open Interview Setup link reaches C4. Minh's independent X3 #50 remains separate.
