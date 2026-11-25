# Self-assessment — PA#3

Submitted by:
- 24127014 — Phạm Nhựt Anh
- 24127079 — Nguyễn Tiến Minh
- 24127233 — Nguyễn Trường Sơn

Draft updated on 25 November 2026. The merged code is based on main at `c678ef8` (#67 and #71 included). Integration evidence uses S3 from #74 at `6572f32`. The route preview also includes #75 at `c50a698`, #76 at `6bfef04` and #77 at `3c11cd7`, which are awaiting merge.

Total I claim: pending the final run / 100. Enter the same total in the submission ZIP name.

| Criterion | Max | I claim | Evidence |
|---|---:|---:|---|
| 1. The whole main flow, in React | 25 | — | `13536a3` adds the C8 → C9 link to main. With S3 integrated, the Executive reached C9 through that link, resolved a named refusal, confirmed, and reloaded both read-only screens. C11 published A01 Pass and A02 Fail, and Student A received both notifications. Some prerequisites used the API. Recheck the full UI sequence using #50. |
| 2. Routing, sign-in and shared state | 10 | — | `client/src/App.jsx`, `client/src/lib/auth.jsx` and `client/src/lib/api.js`. Four demo sign-ins, return to the requested route, sign-out, Back, wrong-role redirection and reload passed in earlier checks. The C1/C3/C4 route preview also passed direct reload, return after Executive sign-in with the original query, and Applicant redirection from all four Executive routes. |
| 3. Data from the API: loading, errors, empty lists | 10 | — | `client/src/lib/useApi.js`. C8, C9, Executive Results and Applicant Notifications passed slow, empty and error/Retry on the integrated mock. C1, C3 and C4 passed comparable checks on their route preview. |
| 4. Forms | 10 | — | The C8 A08 test kept the error on the still-empty Interviewer field and retained input after a failed save (#71). C3 validation and the C4 form were exercised in the integration. The C3 Close Applications regression (#76) and the C5 upload form need verification. |
| 5. The contract and the mock | 15 | — | `docs/api/README.md` lists 33 of 33 endpoints with examples. The fresh main mock answered 89/146. With #74 on the original seeds, the checker answered 146/146 with zero failures and the mock suites passed 39/39. #42 and #43 still need the fresh run after #74 merges. |
| 6. Responsive, semantic, valid | 5 | — | At 360, 768 and 1280 px, the six C1/C3/C4 routes reloaded without page overflow in the route preview. Prior checks covered populated C8, C9 and C11 tables and found zero Nu HTML Checker errors in 21 audit snapshots and four workflow snapshots. Validate the final rendered screens in #48–#50. |
| 7. The brief and the rules file | 10 | — | `brief.md` compiles verbatim prompts by team member, including those from the open integration PRs. `CLAUDE.md` records the React stack, contract-first workflow and acceptance checks. Include prompts recorded after this checkpoint before packaging. |
| 8. AI-LOG.md | 10 | — | `AI-LOG.md` keeps the PA#2 section and groups PA#3 by member. Examples of detected errors and checks include `P3-24127014-16` (timestamp reproduction), `P3-24127079-24` (pending C8 mutation) and `P3-24127233-20` (S3 response headers and PDF fixture verification). |
| 9. Commit history | 5 | — | Sample C2 sequence: `18a7972` (auth contract), `88bcb4d` (auth mock), `953fa40` (sign-in). Schedule and results contracts appear in `50459b8` and `4e94539`; the C9 and C11 client commits are `cc8f2dd` and `1aa30d8`. |
| **Total** | **100** | **—** | |

## What we did not manage

- C1, C3 and C4 have been exercised in a route preview. The main-branch cross-check waits for #75–#77. The C1 Apply link still needs C5, and C3 cannot close an active campaign from its saved working draft.
- C5, C6, C7 and C10 lack merged UI routes. C11's notifications passed in the integration. Showing results on individual applications still depends on C6 (#37).
- Final contract verification on main after #74, cross-check reports #48–#50, the score and the submission ZIP remain pending.

## What we would do differently

Run the complete contract sequence on a fresh mock after each integration merge, and reconcile the route table and team records while the corresponding evidence is still easy to trace.
