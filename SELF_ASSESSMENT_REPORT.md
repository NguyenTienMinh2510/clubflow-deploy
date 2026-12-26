# Self-assessment — PA#6

Team 24127014-24127079-24127233 · CSC13008 · 24KTPM1

- 24127014 — Phạm Nhựt Anh
- 24127079 — Nguyễn Tiến Minh
- 24127233 — Nguyễn Trường Sơn

Draft of 22 December 2026, written on `main` `7fcc0d4`. The build we demo is tag `demo-2` (`4c00da7`, `main` after #218); it adds client colours and effects to tag `demo` (`f01848f`), the build of the recorded video, and changes no server code (`git diff demo demo-2 -- server mock docs/api` is empty). The PA#5 self-assessment is the version of this file at tag `final`.

**DRAFT — Anh and Sơn agreed to the shares in section 1 on #211 on 26 December 2026. Copy this content into the PA#6 template from Classroom and export it to PDF.**

Total we claim: **98 / 100** (build 60 + workflow 38).

## 1. Who did what, and the shares

| Member | Features and server rules | PA#6 work | Share |
|---|---|---|---:|
| Phạm Nhựt Anh (24127014) | F1, F3, F4 (C1, C3, C4); routes 02, 03; R1, the setup locks of R7 | UI refinement #204/#205 (`4cb0463`, `dabd685`); reviews of #207 and #208; the demo video with the team's voices and its step 7.2 fix; the rubric correction on #208 | 33 % |
| Nguyễn Trường Sơn (24127233) | F5, F6, F7, F10 (C5–C7, C10); routes 04, 06; R2–R4, R8 assessments, S4, S5 | Review of #208 with an isolated run (server 110/110, demo scenario 64/64 checks on `demo`); notes on #200; narration | 33 % |
| Nguyễn Tiến Minh (24127079) | F2, F8, F9, F11 (C2, C8, C9, C11); the shared client; routes 01, 05, 07; R5–R8 results, S1–S3; rules file, hook, CI, `HARNESS.md` | C5 availability picker #206 (`0eddb3e`); demo script and timeline #208, #216; the screen recording; oral question sets; merging logs; this report | 34 % |

Evidence for the shares, at tag `demo-2` (`4c00da7`). Commits: `git shortlog -sne --no-merges demo-2`, all e-mail identities of a member added together. Lines: the added column of `git log demo-2 --no-merges --numstat` over the listed paths, without `package-lock.json`.

| Member | Commits | Lines added in `client/`, `server/`, `mock/`, `docs/api/`, `tools/`, `scripts/`, `.githooks/`, `.github/` |
|---|---:|---:|
| Anh | 106 (22 %) | 6,911 (24 %) |
| Sơn | 135 (28 %) | 9,051 (31 %) |
| Minh | 249 (51 %) | 12,880 (45 %) |

We declare an equal split. Each member owns four features or three plus the setup locks, the server routes and tests behind them, and a part of the PA#6 hand-in. Minh's higher commit count comes mostly from coordination (the shared client, the harness, merges of logs and reports); Anh's demo video and the screenshots and evidence of #204/#205 are not code lines.

## 2. The final build — 60 points

We demo live, on the real back end, one signed-in window per role, from seed data. Step numbers refer to `docs/pa6/PA6-demo-timeline.md`; the 5-minute live plan is the section *Bản demo live 5 phút*, and every other row is ready when you ask for it.

| # | Feature | Max | We claim | Where we show it |
|---|---|---:|---:|---|
| F1 | Published campaign page | 3 | 3 | 4.1–4.3: signed out, `/campaign` shows the description, dates, instructions, departments, positions with quotas and requirements; *Apply* goes to sign-in and back to the form |
| F2 | Sign-in and roles | 6 | 6 | 1.1–1.4: three demo accounts, each on its own home; another role's URL returns to the user's home (`RequireRole`); sign out; signed out, `/applicant/applications` goes to sign-in and back; reload keeps the session. S4: `requireRole` on every route |
| F3 | Create and publish a campaign | 6 | 6 | 2.1–2.4, 8.1: rows added and removed; closing date before opening and an empty name refused with a message under each field (R1, `validateCampaign`); *Save as Draft*, *Preview*, *Publish*; *Close Applications* (product owner decision Q-03) |
| F4 | Interview setup | 4 | 4 | 3.1–3.3, 9.6: interviewers per position, availability, rooms from the list, one slot length (15/20/30) |
| F5 | Apply | 7 | 7 | 5.1–5.4, 8.2: non-PDF and > 5 MB refused before sending and by the API (`%PDF-` check, 5 MB limit, R2/R3, S5); A14 and A15 created; the same position again opens A14 (409); closed campaign shows the error and keeps what was entered |
| F6 | My applications | 4 | 4 | 6.1, 11.1, 14.2: one row per application with status, interview time and room after confirmation, final result after publishing; only the applicant's own rows (S4) |
| F7 | Application review | 7 | 7 | 7.1–7.6: statistics, search, filter, sort, pagination, CSV export; drawer with CV and statement beside the list; internal note; Shortlist/Reject change only that application (R4); closing the drawer and reloading keep the filters |
| F8 | Draft schedule | 8 | 8 | 9.1–9.8: Generate; Proposed, A08 Unassigned with its reason, Conflict naming the same applicant (R5, R6); Edit, Resolve, + Assign Slot, Save Changes; export |
| F9 | Confirm the schedule | 6 | 6 | 9.4, 10.1–10.2: refused with 409 naming every Conflict and Unassigned application; after confirmation the schedule and campaign are read-only and the API refuses writes (`assertNotConfirmed`, R7) |
| F10 | Interviews and assessments | 5 | 5 | 12.1–12.3: the interviewer sees only assigned interviews and downloads only those CVs (S4); one assessment per interview, after confirmation (R8) |
| F11 | Results | 4 | 4 | 13.1–14.2: publishing refused while a decision is missing; Pass/Fail for each application; published results read-only; the applicant sees the result on each application and an in-app notification (R8) |
| | **Build** | **60** | **60** | |

## 3. Our LLM workflow — 40 points

W1 follows one change: Anh's interview setup API (#97, route 03), done with Codex.

| # | Max | We claim | Evidence in the repository |
|---|---:|---:|---|
| W1.1 Brief | 4 | 2 | `brief/pa4/brief-24127014.md` Prompt 5 and the constraints at its top (own files only, failing tests before code, do not change tests, contracts or seed to make a test pass); done = `npm test` green. The prompt itself was short ("tiếp tục") and the constraints were recorded as the session's standing rules, so we claim the partial level |
| W1.2 Commit before handoff | 2 | 2 | Tests `5dc7cc9` committed before the implementation `af6af47`: `git diff 5dc7cc9 af6af47` is what the assistant wrote |
| W1.3 Check after the change | 4 | 4 | `brief/pa4/evidence/24127014-setup-api/setup-final-test.txt`: `npm test` 31/32, actual 400, expected 409; `setup-corrected-test.txt`: 32/32 |
| W1.4 What we changed or rejected | 4 | 4 | `b99ac36` corrects the assistant's inconsistent fixture (availability left on the old date) without touching any assertion; `HARNESS.md` incident 3 |
| W1.5 AI-LOG entry | 2 | 2 | `ai-log/pa4/AI-LOG-24127014.md` P4-24127014-12: Changed names `5dc7cc9` and `af6af47`, *Unexpected gate result* names `b99ac36`, Rejected says what was refused, Commit lists all three |
| W2.1 Test run of the demo commit | 4 | 4 | CI run 51818080925 on `4c00da7`, green: https://github.com/NguyenTienMinh2510/clubflow/actions/runs/51818080925 |
| W2.2 A check went red because of the assistant | 4 | 4 | Incident 6: `3a36a79` red (array decision answered 500), fixed by `19b88a5`; incident 10: `4719470` red, fixed by `d3f050a` |
| W2.3 Stopping test edits | 4 | 4 | `.githooks/pre-commit` refuses placeholder assertions, `.skip`, `.only`, `todo` (added to the hook in `a14ea9f`, to `CLAUDE.md` in `4582fdf`), with its own test `scripts/pre-commit.test.mjs`; incident 8 is the time we caught it; `HARNESS.md` → *Weakened gates* |
| W3.1 Instructions file | 2 | 2 | `CLAUDE.md`: stack, port 3001, gate commands, A01/A02 independence, files not to touch, the server's *never* list |
| W3.2 Change after an incident | 2 | 2 | `4582fdf` after incident 8; `4b17053` after incident 2 (`HARNESS.md` → *Rules file timeline*) |
| W3.3 A line that prevented a later mistake | 2 | 2 | The key-like string check named in `CLAUDE.md` (Git section) refused a real later commit: a database URL example in `HARNESS.md`, replaced by a pointer to `server/.env.example` (`ai-log/pa4/AI-LOG-24127079.md` line 419) |
| W4.1 Changed / Rejected lines | 2 | 2 | P4-24127014-12: Changed names `5dc7cc9` and `af6af47`, the next line the fixture correction `b99ac36`; Rejected refuses weakening the expected status, and `git show b99ac36 -- server/test` shows no assertion changed. P4-24127079-19: Changed names the red test `3a36a79` and its fix `19b88a5` |
| W4.2 Human gate | 2 | 2 | `HARNESS.md` → *Human gates*: merging the rebuilt test chain #170–#174 waited for the lecturer and Minh's approval (#106); changing a committed S5 assertion was Minh's decision (#109) |
| W4.3 Tool: none | 2 | 2 | P4-24127014-14: Anh wrote the S1 assertion `assert.equal(injected.status, 404)` and its explanation without the assistant, so that one security assertion is the student's own reasoning; `HARNESS.md` → *Human gates*, last paragraph |
| | **40** | **38** | |

## 4. What does not work yet

- **CV on the interviewer screen** is downloaded (`Download CV (PDF)`), not shown inside the page; the executive's drawer shows it inline.
- **Client tests are not in CI.** `client/test/` and the hook test run only locally (`HARNESS.md`, incident 7).
- **Three React lint warnings** and Vite's chunk-size warning remain; they do not fail the gates.
- **No e-mail.** Notifications are in-app only, as the brief asks.
- **Seed availability.** With the seed, A08 stays Unassigned until the Executive extends Phạm Minh Đức's availability; the demo does this on purpose (rows 9.6–9.7).
