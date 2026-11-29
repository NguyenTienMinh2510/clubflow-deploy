# Self-assessment — PA#3

Submitted by:
- 24127014 — Phạm Nhựt Anh
- 24127079 — Nguyễn Tiến Minh
- 24127233 — Nguyễn Trường Sơn

Draft updated on 29 November 2026. The submission branch uses main at `02ae7d6`, which includes C1, C7 and C10; since `282a479` main only added team records, so the app under test is unchanged. X1 (#48), X2 (#49) and X3 (#50) are complete and closed. [X1 cross-check](https://github.com/NguyenTienMinh2510/clubflow/issues/48#issuecomment-7249907048) · [X2 cross-check](https://github.com/NguyenTienMinh2510/clubflow/issues/49#issuecomment-7206912071) · [X3 cross-check](https://github.com/NguyenTienMinh2510/clubflow/issues/50#issuecomment-7250290932)

Total I claim: pending final scoring / 100. Enter the same total in the submission ZIP name.

| Criterion | Max | I claim | Evidence |
|---|---:|---:|---|
| 1. The whole main flow, in React | 25 | — | The production build from main `282a479` passed C1–C11 using the UI and four demo accounts. The flow created A13, confirmed nine interviews, submitted two assessments and published separate A01 Pass and A02 Fail results with two notifications. X1 recorded a separate run on the same main commit. |
| 2. Routing, sign-in and shared state | 10 | — | `client/src/App.jsx`, `client/src/lib/auth.jsx` and `client/src/lib/api.js`. Both C4 routes and the C3 edit route returned to the intended URL after sign-in. All six wrong-role pairs tested on main returned to the correct home (#50). C5/C6 (#79) and C10 (#81) passed direct load, sign-in return and wrong-role checks on their PR builds. |
| 3. Data from the API: loading, errors, empty lists | 10 | — | `client/src/lib/useApi.js`. C3 and C4 passed four mock modes and Retry on main (#50). X2 exercised C8, C9, Executive Results and Applicant Notifications in the same four modes on `64df289` and read the mock logs. |
| 4. Forms | 10 | — | C4 saved the slot length with a single PUT, updated from the response and retained the value after reload (#50). On main `7d1ee20`, C3 checked required-field feedback, Preview, Draft, Publish and Close. Close preserved the configured deadline, published name, draft and existing applications. #79 form tests passed 3/3. The combined preview uploaded a PDF and reopened the existing application on a duplicate. |
| 5. The contract and the mock | 15 | — | The standard checker on a fresh mock at `282a479` answered **146/146**, exit 0, with examples for **33/33 endpoints**. #42 and #43 are Done. The A3/S3 mock suites passed 39/39 at main `b7ae780`. |
| 6. Responsive, semantic, valid | 5 | — | In the main `282a479` walkthrough, 16 states had one h1 and fit 360, 768 and 1280 px. The local Nu browser checker reported zero errors and warnings on their rendered HTML. X1 independently validated the rendered C5/C6 and C7/C10 pages in its browser checker. |
| 7. The brief and the rules file | 10 | — | `brief.md` groups the three members' PA#3 prompts and includes the archived PA#2 brief. `CLAUDE.md` records the React stack, contract-first workflow and acceptance checks. Refresh the open PR records before the final package. |
| 8. AI-LOG.md | 10 | — | `AI-LOG.md` keeps the PA#2 section and groups PA#3 by member. Examples of detected errors and checks include `P3-24127014-16` (timestamp reproduction), `P3-24127079-24` (pending C8 mutation) and `P3-24127233-20` (S3 response headers and PDF fixture verification). |
| 9. Commit history | 5 | — | Sample C2 sequence: `18a7972` (auth contract), `88bcb4d` (auth mock), `953fa40` (sign-in). Git ancestry also confirms C3 `df98a72` → `1f7ac55` → `a0a3c75` and C4 `fa28bf3` → `6644a09` → `e3d9eda` (contract, mock, UI). Schedule and results contracts appear in `50459b8` and `4e94539`; the C9 and C11 client commits are `cc8f2dd` and `1aa30d8`. |
| **Total** | **100** | **—** | |

## What we did not manage

- The complete UI walkthrough passed on main `282a479` and X1, X2 and X3 are closed; the X1 evidence is merged in #84.
- The score, approval of this hand-in PR, validation of the submission revision and the final ZIP remain pending.

## What we would do differently

Run the complete contract sequence on a fresh mock after each integration merge, and reconcile the route table and team records while the corresponding evidence is still easy to trace.
