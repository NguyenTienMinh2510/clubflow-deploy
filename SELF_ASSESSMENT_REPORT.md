# Self-assessment — PA#3

Submitted by:
- 24127014 — Phạm Nhựt Anh
- 24127079 — Nguyễn Tiến Minh
- 24127233 — Nguyễn Trường Sơn

Draft updated on 26 November 2026. The submission branch uses main at `cdedb6a`, which includes the S3 mock (#74) and C4 Interview Setup (#77). Separate preview evidence is identified by PR and commit below. The GitHub Project tracks the remaining cross-checks in #48–#50.

Total I claim: pending the final run / 100. Enter the same total in the submission ZIP name.

| Criterion | Max | I claim | Evidence |
|---|---:|---:|---|
| 1. The whole main flow, in React | 25 | — | On main `b7ae780`, Playwright followed C8 → C9, saw a refusal naming A08, confirmed nine rows and reloaded both read-only screens (#46). The #75/#79 preview at `3796916` / `3458121` returned from sign-in to C5 with both IDs, opened A01 on duplicate, submitted A13, downloaded its PDF and showed independent A01 Pass and A02 Fail after publication. Executive prerequisites for that preview used documented APIs. The complete UI walkthrough remains #50. |
| 2. Routing, sign-in and shared state | 10 | — | `client/src/App.jsx`, `client/src/lib/auth.jsx` and `client/src/lib/api.js`. Both C4 routes on main returned to the intended URL after sign-in and redirected Applicant and Interviewer to their own homes (#50). C5/C6 (#79) and C10 (#81) passed direct load, sign-in return and wrong-role checks on their PR builds. |
| 3. Data from the API: loading, errors, empty lists | 10 | — | `client/src/lib/useApi.js`. C4 on main passed normal, slow, error and empty modes. A direct C4 detail load sent five distinct GETs, and Retry recovered after the mock restarted (#50). Prior browser checks covered the four modes for C8, C9, Executive Results and Applicant Notifications. |
| 4. Forms | 10 | — | C4 saved the slot length with a single PUT, updated from the response and retained the value after reload (#50). #76 at `3ddd97b` closed an accepting campaign after Save as Draft and reload while keeping the published name and working draft separate. #79 form tests passed 3/3. The combined preview uploaded a PDF and reopened the existing application on a duplicate. |
| 5. The contract and the mock | 15 | — | On main `cdedb6a` and on the rebuilt hand-in branch with the same runtime, the fresh standard checker answered **146/146**, exit 0, with examples for **33/33 endpoints**. #42 and #43 are Done. Contracts 05 and 07 passed 15/15 and 12/12, and the A3/S3 mock suites passed 39/39 at main `b7ae780`. |
| 6. Responsive, semantic, valid | 5 | — | Both C4 URLs on main loaded and reloaded at 360, 768 and 1280 px without page overflow. Nu HTML Checker reported zero errors on the normal and Confirmed C4 snapshots (#50). Prior checks covered the populated C8/C9/C11 tables. Final rendered validation for the remaining screens is part of #48–#50. |
| 7. The brief and the rules file | 10 | — | `brief.md` groups the three members' PA#3 prompts and includes the archived PA#2 brief. `CLAUDE.md` records the React stack, contract-first workflow and acceptance checks. Refresh the open PR records before the final package. |
| 8. AI-LOG.md | 10 | — | `AI-LOG.md` keeps the PA#2 section and groups PA#3 by member. Examples of detected errors and checks include `P3-24127014-16` (timestamp reproduction), `P3-24127079-24` (pending C8 mutation) and `P3-24127233-20` (S3 response headers and PDF fixture verification). |
| 9. Commit history | 5 | — | Sample C2 sequence: `18a7972` (auth contract), `88bcb4d` (auth mock), `953fa40` (sign-in). Schedule and results contracts appear in `50459b8` and `4e94539`; the C9 and C11 client commits are `cc8f2dd` and `1aa30d8`. |
| **Total** | **100** | **—** | |

## What we did not manage

- C4 passed its main-branch cross-check. C1 (#75), C3 (#76) and C5/C6 (#79) still need to land. C3 → C4 and the final Apply → sign-in → C5 checks must be repeated on main after those merges.
- C7 (#80) still needs to retain an unsaved note when an Executive refreshes after a conflict. C10 (#81) still needs to check for a saved assessment before enabling a retry after an uncertain response. Both routes were exercised on their PRs.
- Final validation on the submitted revision, cross-check reports #48–#50, the score and the final ZIP remain pending.

## What we would do differently

Run the complete contract sequence on a fresh mock after each integration merge, and reconcile the route table and team records while the corresponding evidence is still easy to trace.
