# Self-assessment — PA#3

Submitted by:
- 24127014 — Phạm Nhựt Anh
- 24127079 — Nguyễn Tiến Minh
- 24127233 — Nguyễn Trường Sơn

Draft updated on 27 November 2026. The submission branch uses main at `64df289`, which includes C3, C4 and C5/C6. X2 is complete, including the C11 results shown on the C6 application pages. Separate preview evidence is identified by PR and commit below. [C3/C4 cross-check](https://github.com/NguyenTienMinh2510/clubflow/issues/50#issuecomment-7195495231) · [X2 cross-check](https://github.com/NguyenTienMinh2510/clubflow/issues/49#issuecomment-7206912071)

Total I claim: pending the final run / 100. Enter the same total in the submission ZIP name.

| Criterion | Max | I claim | Evidence |
|---|---:|---:|---|
| 1. The whole main flow, in React | 25 | — | C3 → C4 passed on `7d1ee20`. X2 confirmed C8 → C9 and C11 → C6 on main `64df289`, including a refused Confirm, independent A01 Pass and A02 Fail, and two notifications. The #75 `2f67ab5` preview with main passed C1 Apply → sign-in → C5, duplicate A01, new A13 and matching CV bytes. Executive prerequisites in the C1 preview used documented APIs. The complete UI walkthrough remains #50. |
| 2. Routing, sign-in and shared state | 10 | — | `client/src/App.jsx`, `client/src/lib/auth.jsx` and `client/src/lib/api.js`. Both C4 routes and the C3 edit route returned to the intended URL after sign-in. All six wrong-role pairs tested on main returned to the correct home (#50). C5/C6 (#79) and C10 (#81) passed direct load, sign-in return and wrong-role checks on their PR builds. |
| 3. Data from the API: loading, errors, empty lists | 10 | — | `client/src/lib/useApi.js`. C3 and C4 passed four mock modes and Retry on main (#50). X2 exercised C8, C9, Executive Results and Applicant Notifications in the same four modes on `64df289` and read the mock logs. |
| 4. Forms | 10 | — | C4 saved the slot length with a single PUT, updated from the response and retained the value after reload (#50). On main `7d1ee20`, C3 checked required-field feedback, Preview, Draft, Publish and Close. Close preserved the configured deadline, published name, draft and existing applications. #79 form tests passed 3/3. The combined preview uploaded a PDF and reopened the existing application on a duplicate. |
| 5. The contract and the mock | 15 | — | The standard checker on a fresh mock at main `64df289` answered **146/146**, exit 0, with examples for **33/33 endpoints**. #42 and #43 are Done. Contracts 05 and 07 passed 15/15 and 12/12, and the A3/S3 mock suites passed 39/39 at main `b7ae780`. |
| 6. Responsive, semantic, valid | 5 | — | C3/C4 loaded and reloaded at 360, 768 and 1280 px without page overflow (#50). X2 reported zero Nu errors and warnings for 28 rendered documents on `64df289`, covering C2, C8, C9, C11 and supporting C6 states (#49, evidence PR #82). Final checks on the submission revision remain in #48 and #50. |
| 7. The brief and the rules file | 10 | — | `brief.md` groups the three members' PA#3 prompts and includes the archived PA#2 brief. `CLAUDE.md` records the React stack, contract-first workflow and acceptance checks. Refresh the open PR records before the final package. |
| 8. AI-LOG.md | 10 | — | `AI-LOG.md` keeps the PA#2 section and groups PA#3 by member. Examples of detected errors and checks include `P3-24127014-16` (timestamp reproduction), `P3-24127079-24` (pending C8 mutation) and `P3-24127233-20` (S3 response headers and PDF fixture verification). |
| 9. Commit history | 5 | — | Sample C2 sequence: `18a7972` (auth contract), `88bcb4d` (auth mock), `953fa40` (sign-in). Git ancestry also confirms C3 `df98a72` → `1f7ac55` → `a0a3c75` and C4 `fa28bf3` → `6644a09` → `e3d9eda` (contract, mock, UI). Schedule and results contracts appear in `50459b8` and `4e94539`; the C9 and C11 client commits are `cc8f2dd` and `1aa30d8`. |
| **Total** | **100** | **—** | |

## What we did not manage

- C1 (#75) remains in Draft. The Apply → sign-in → C5 handoff ran on the combined preview. It must still run on main for #50.
- C7 (#80) is approved for merge. C10 (#81) recovers an already saved assessment after a failed response, but an invalid optional score can currently be saved as blank. The final C1–C11 walkthrough depends on C1, C7 and C10 reaching main.
- X1 (#48), the remaining X3 checks (#50), validation of the submission revision, the score and the final ZIP remain pending.

## What we would do differently

Run the complete contract sequence on a fresh mock after each integration merge, and reconcile the route table and team records while the corresponding evidence is still easy to trace.
