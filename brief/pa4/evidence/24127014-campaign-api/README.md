# Campaign API implementation checkpoint — 24127014

Date: 2 December 2026. Implementation commit: 6f313b4. Original R1 tests: f6a2da8 (format-only b76027e). Additional state tests: 238bbc5, committed before implementation.

## Completed checks

- Actual Express/PostgreSQL server: npm run format:check and npm run lint exit 0; npm test 27/27, zero skips. State tests cover private draft/public/preview separation, no persistent preview IDs, persisted draft/new position ID from a separate Node server process without reseeding, Close idempotence/deadline/application preservation, rejected writes after Close, non-JSON Close rejection and actual empty-body success.
- Replayed the exact original f6a2da8 R1 file against implemented routes: 3/3 pass. The temporary replay file was removed; assertions were not edited.
- Original lecturer checker, fresh seed, --strict-values --only 02-campaigns.md: 26/32, exit 1. Six failures remain shared error-convention mismatches, not a completed backend contract acceptance. Raw output identifies every mismatch. The first public-missing-ID wording defect was corrected before this final run. No contract/checker/seed/shared error/auth source was changed to obtain green.
- Auth review #137 at 30b1a34: local 20/20, format/lint pass; strict auth contract 5/5. Approved exact head, URL in auth-review.json.
- Scheduling review #138 at 8c0011a: supplied suite 32/32 passes, but the independent real-HTTP lock-wait probe reproduces a stale-duration race: database duration 30, generated duration 20, response 201. Requested changes. Raw script/output and review URL are included. The probe was executed from a temporary directory containing a detached checkout named schedule/; its relative imports reflect that exact layout. Only a disposable PostgreSQL 17.7 database was changed.

## Remaining shared contract mismatches

No-token 401 messages (two examples): Sign in first. versus shared Sign in to continue. Wrong-role 403 (three examples): Your role may not do this. versus shared You are not allowed to do this. Malformed JSON (one example): expected The body is not valid JSON. with fields {}, shared handler returns The request body is not valid JSON. with fields.body. Shared source belongs to Minh; reported at issue #96, comment 7350843846. Preserve original assertions and coordinate a reviewed shared fix or explicit contract decision.

## Scope and dependencies

This branch carries the committed R1 red history and pending personal contract/harness records, plus reviewed auth #137 for checker sign-in. Existing M-1/M-2 are now on main. Added only campaign validation/data/routes and their mount in app.js; no setup route, schema migration, dependency, shared error-handler change or client change. Canonical date/windows are read-only assertions; content writes and reference checks share a transaction locking schedules before campaigns. #98 still needs the shared M-5 helper/integration; no completed R7 or whole-app concurrency claim.

Do not close #96 until strict contract acceptance is resolved and the final PR is approved/merged. Do not merge red PR #136 alone; the implementation carries its original test history. HARNESS reserved automatic-gate slot is restored, and the human/one-off detected incidents remain 4/5. Manual student work is still not fabricated.
