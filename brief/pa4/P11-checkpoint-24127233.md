# P11 checkpoint — Sơn, 2026-12-04

## Published work

| PR | Issue | HEAD | Base | State |
|---|---|---|---|---|
| [#160](https://github.com/NguyenTienMinh2510/clubflow/pull/160) | #107 | 1503e83 | main | Draft, no approval |
| [#163](https://github.com/NguyenTienMinh2510/clubflow/pull/163) | #109 | 92fda8b | server/107-applications-api | Draft, no approval |
| [#164](https://github.com/NguyenTienMinh2510/clubflow/pull/164) | #110 | 147e194 | test/109-s5-upload-security | Draft, no approval |
| [#165](https://github.com/NguyenTienMinh2510/clubflow/pull/165) | #111 | d512cc1 | test/110-s1-applications-sql | Draft, no approval |
| [#166](https://github.com/NguyenTienMinh2510/clubflow/pull/166) | #108 | c970959 | server/111-assessments-api | Draft, no approval |

Merge order: #160, #163, #164, #165, #166. Client CI passes on all five; server CI fails only on the pending human R4 guard. Nothing was merged today in P11.

## Verification

Full regression at c970959: 105/106, 0 skip. Contract 04 normal 38/38, 06 normal 27/27, 05 strict 17/17, 07 strict 18/18. Strict 04 36/38 and strict 06 26/27 are binary-body checker limitations, not strict passes. Details: [evidence](evidence/24127233-p11/runtime-verification.json).

## Reviews

Given: #161 APPROVE (498097a), #162 REQUEST_CHANGES (cad6a47, waiting for Anh). Requested from Minh: #159, #160, #163–#166. No review request pending for Sơn.

## Progress

| Issue | Status | Note |
|---|---|---|
| #103 | DONE | Schema handoff acknowledged by Minh; issue still Open. |
| #104 | IN_REVIEW | Contracts 04/06 merged; runtime receipts available, acceptance after integration. |
| #105 | IN_REVIEW | R2 8/8; written-first history preserved in #160. |
| #106 | BLOCKED | R3 and note isolation pass; human R4 assertion missing. |
| #107 | IN_REVIEW | Draft #160; red only on the R4 guard; no approval. |
| #108 | IN_REVIEW | Draft #166; S4 5/5. |
| #109 | IN_REVIEW | Draft #163; S5 5/5. |
| #110 | IN_REVIEW | Draft #164; S1 3/3. |
| #111 | IN_REVIEW | Draft #165; R8 9/9. |
| #112 | BLOCKED | Not started; needs #107/#111 on main. |
| #113 | READY | Not started; cross-check on main after integration. |
| #114 | IN_PROGRESS | Records up to P11; human contribution and BACKEND.md rows outstanding. |

## Next actions

1. Sơn writes the R4 comparison at server/test/r3-r4-application-independence.test.js:157 (preserved copy in .local-test/worktrees/106), then removes the guard only after it is verified.
2. Propagate that commit through the stacked branches with merges, without rewriting history; rerun tests and CI.
3. Minh reviews the latest HEADs; merge in order, retargeting each PR to main after its parent merges.
4. #112 and #113 only after the code is on main.
