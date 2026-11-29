# X1 preflight and runtime checklist — Pham Nhut Anh (24127014)

Date: 2026-11-26. Issue #48. Main inspected: 7d1ee20. This is PREPARATION/static history evidence, not completed runtime cross-check.

## Actual history preflight

For each first UI addition, inspected its parent tree: the relevant contract and S3 module already exist and mock/server.mjs invokes createApplicationRoutes. This checks ancestry/source presence, not behavioral correctness or every later commit. Complete record: evidence/x1/history-preflight-2026-11-26.json.

| Step | First UI commit | Contract/mock present and registered in parent |
|---|---|---|
| C5 | 049e107 | verified statically |
| C6 list | 049e107 | verified statically |
| C6 detail | 049e107 | verified statically |
| C7 | 390fb1c | verified statically |
| C10 schedule | 293f4a6 | verified statically |
| C10 assessment | 293f4a6 | verified statically |

## Main runtime gate

- S4 #79 (C5/C6): approved, not merged at this check. Its actual applicant routes exist on the branch.
- S5 #80 (C7): Draft, not merged.
- S6 #81 (C10): Draft, not merged.
- Wrong-role shared guard #63 and S3 mock #74 are merged.
- Execute each runtime group only after its actual screen merges to main. Do not reuse candidate/combined-branch results as main PASS.

## Runtime record — all PENDING

| Group | Required checks | Status |
|---|---|---|
| Setup | Pin main SHA, fresh/reused mock state, build dist, record command/port/mode and request logs | PENDING |
| C5 | Position context, labels, required fields, PDF/size/300-word boundaries, >=3 distinct offered windows, one POST while pending, retained File/contacts after failure, duplicate recovery, closed intake | PENDING |
| C6 | Own list/detail/CV, separate A01/A02, no private notes, no draft interview/unpublished result leakage, Confirmed interview and Published per-application result | PENDING |
| C7 | Authorized campaign scope, search/filter/sort/page, API-derived counts, review note/screening per application, CSV, 400 retention, Confirmed write locks | PENDING |
| C10 | Actual confirmed assignment list/detail/CV, no access based on qualification alone, assessment validation/API bounds, retained values and exactly one save, after-prerequisite direct route messages | PENDING |
| Modes | normal/slow/error/empty, loading, one request per loaded resource, Retry without document reload and honest empty counts | PENDING |
| Layout | Direct route and reload at 360/768/1280, no page overflow, readable drawer/list, standalone controls >=44px, visible keyboard focus | PENDING |
| Roles | Both anonymous return-to navigation and all six wrong-role pairs; menu shows only the current role's links | PENDING |
| HTML | Rendered HTML of actual merged screens validated in the W3C browser validator; record 0 errors or exact findings | PENDING |
| Full lifecycle | Start from an explicitly fresh state; screening -> schedule/Close/repair/Confirm -> assessments/results, maintaining independent A01/A02 projections | PENDING |

Copy results into #48 item by item with actual revision, state/mode/width, expected/observed result and evidence. Failures go to the owner to fix with a new PR; do not edit Son-owned source under this task. Keep fixture-only boundary probes separate from the normal main run. Cross-check does not itself authorize merging teammate PRs.

## Runtime completion — 2026-11-29

Main 282a479 includes C1/C5/C6/C7/C10. The dated pending table above is historical preparation. See [X1 completion](X1-completion-24127014.md) for executed checks, actual-main UI lifecycle and provenance; #84 still needs peer approval/merge for the personal records.
