# Self-assessment — PA#3

Submitted by:
- 24127014 — Phạm Nhựt Anh
- 24127079 — Nguyễn Tiến Minh
- 24127233 — Nguyễn Trường Sơn

Draft prepared on 25 November 2026. The evidence below refers to main at `04bea5b` and, where stated, a temporary integration of PRs #67, #74 and #71.

Total I claim: pending the final run / 100. Enter the same total in the submission ZIP name.

| Criterion | Max | I claim | Evidence |
|---|---:|---:|---|
| 1. The whole main flow, in React | 25 | — | C2 sign-in works on `main`. In the temporary integration, the Executive went from C8 to C9 through the app, published separate A01 Pass and A02 Fail decisions, and Student A received both C11 notifications. Missing UI prerequisites were set through the API for this test. |
| 2. Routing, sign-in and shared state | 10 | — | `client/src/App.jsx`, `client/src/lib/auth.jsx`, `client/src/lib/api.js`. Four demo sign-ins, return to the requested route, sign-out, Back, wrong-role redirection and direct reload passed in Chromium. |
| 3. Data from the API: loading, errors, empty lists | 10 | — | `client/src/lib/useApi.js`. In the temporary integration, C8, C9, Executive Results and Applicant Notifications passed slow, empty and error modes. Retry after restarting the mock sent one request and recovered without page reload. |
| 4. Forms | 10 | — | The sign-in and C8 forms show field-level errors. PR #71's A08 test verified that changing Start time kept the error on the still-empty Interviewer field and that a failed API save kept the input. The C5 upload form still needs a browser test. |
| 5. The contract and the mock | 15 | — | `docs/api/README.md` lists 33 of 33 endpoints with examples. The fresh `main` mock answered 27 of 146 examples as written. The #67/#74 integration answered 146 of 146 on the original seeds. The final 0-FAIL run on `main` is pending. |
| 6. Responsive, semantic, valid | 5 | — | Vite preview on Chromium at 360, 768 and 1280 px. No page overflow on checked routes or populated C8, C9 and C11 tables. Nu HTML Checker reported zero errors across 21 rendered snapshots in the prior audit and four workflow snapshots after the C8 link. |
| 7. The brief and the rules file | 10 | — | `brief.md` compiles the three members' source prompts. `CLAUDE.md` records the React stack, contract-first workflow and acceptance checks. Reconcile duplicate source labels and include any sessions logged after this draft. |
| 8. AI-LOG.md | 10 | — | `AI-LOG.md` preserves PA#2 and contains the three PA#3 records. For example, entries `P3-24127079-24` and `P3-24127079-26` describe issues caught and the checks that followed. Confirm each member's evidence against the relevant commits. |
| 9. Commit history | 5 | — | Sample C2 sequence: `18a7972` (auth contract), `88bcb4d` (auth mock), `953fa40` (sign-in). Schedule and results contracts appear in `50459b8` and `4e94539`; the C9 and C11 client commits are `cc8f2dd` and `1aa30d8`. |
| **Total** | **100** | **—** | |

## What we did not manage

- At this checkpoint, C1, C3–C7 and C10 had not been verified as browser steps on `main`. PR #71 supplies C8 separately.
- C9 and C11 depend on the complete mock. C11's in-app notifications passed in the integration, while the result display on the application itself still depends on C6.
- The final walkthrough, linked issue cross-checks and submission build are pending.

## What we would do differently

Run the complete contract sequence on a fresh mock after each integration merge, and reconcile the route table and team records while the corresponding evidence is still easy to trace.
