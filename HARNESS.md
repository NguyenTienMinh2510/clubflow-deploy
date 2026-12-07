# ClubFlow — Harness

The rules, gates and human checks around the AI assistants we used to build ClubFlow. Every claim below points to a commit, a CI run or an AI log entry. If this file and the Git history disagree, the history is right.

## 1. Team

| Name | Student ID | Built | Harness work |
|---|---|---|---|
| Phạm Nhựt Anh | 24127014 | PA3 C1/C3/C4; PA4 campaign/setup work in progress | Contracts 02/03, assigned gate reviews, incidents 3/4/5; R1 contribution prepared |
| Nguyễn Trường Sơn | 24127233 | PA3 C5/C6/C7/C10; PA4 contracts 04/06, routes and tests for R2–R4, R8 assessment, S4, S5, client on the real API | Contracts 04/06, tests for assigned rules, PR reviews of Anh, X2 cross-check preparation, incidents 8/9/10 |
| Nguyễn Tiến Minh | 24127079 | PA3 C2/C8/C9/C11 and the shared client (router, auth, API helper, layout); PA4 server foundation (config, DB, error shape, auth), contracts 01/05/07, routes and tests for R5–R7, R8 results, S1–S3, the shared client on the real API, integration | Rules file, pre-commit hook, CI, this file, incidents 6/7/11/12, X3 cross-check |

## 2. The gates

| Gate | Checks | Tool | Command | Runs where | Added in | Red run / commit |
|---|---|---|---|---|---|---|
| Formatter | Every file in `client/` and `server/` is Prettier-formatted | `prettier` | `npm run format:check` (in `client/` and in `server/`) | Local; CI | `035eef0` (client), `b1f17e0` (server); CI: `cc5470c` (2026-12-01) | Local: `format:check` failed on 41 files at `035eef0` and on 3 files at `b1f17e0`; the format-only commits `eca5a3b`, `8309769` turned it green (AI log P4-24127079-12). Never red in CI: the CI step was added after the reformat, on purpose (see *Rejected* in P4-24127079-12) |
| Linter (client) | JS/JSX errors | `oxlint` | `npm run lint` (in `client/`) | Local; CI | Local: `4f484e4` (2026-11-18); CI: `000b6bd` (PR #89, 2026-12-01) | Never red: no lint error has been committed. It reports two warnings (fast refresh in `auth.jsx`, setState in the `useApi` effect), which do not fail the gate |
| Linter (server) | JS errors in `src/` and `test/` | `oxlint` | `npm run lint` (in `server/`) | Local; CI | `2477047` (2026-12-01); CI: `cc5470c` | Red at `2477047` (local): `npm run lint` exited 1 with "No files found to lint", because the package was committed before any source; green from `3046ddd`. It never caught an assistant error. The assistant once wrote an `eslint-disable` comment in `src/errors.js` instead of fixing the cause; it was replaced by naming the parameter `_next` before commit (AI log P4-24127079-12, *Changed*) |
| Test | Business rules R1–R8, S1–S5 over real HTTP, on PostgreSQL | `node:test` | `npm test` (in `server/`) | Local; CI (`postgres:17` service) | `68b1539` (first tests, red: module not found); CI: `cc5470c` | All 18 failed CI runs of the repository up to 2026-12-06 (`gh run list --status failure`; each commit ran twice, on push and on pull request) failed at the `npm test` step. **6 runs, expected red before the code:** R1 on `71e071b` ([46800833343](https://github.com/NguyenTienMinh2510/clubflow/actions/runs/46800833343)), R2 on `6e63b9c` and `0e91f46`; every failure is a `404` from a missing route. **2 runs, mixed:** `f2d9f22` had route 04's list and screening but not yet its POST, so 10 R2/R3 tests failed with `404` and the 11th was the R4 `assert.fail` placeholder of incident 8 ([47307528454](https://github.com/NguyenTienMinh2510/clubflow/actions/runs/47307528454) and 47307512044: `not ok 54 - R4 shortlisting A01 leaves A02 unchanged — human assertion pending`, `# fail 11`). **10 runs, placeholder red only:** `1503e83`, `92fda8b`, `147e194`, `d512cc1`, `c970959` each failed only on that placeholder, for example [47311223309](https://github.com/NguyenTienMinh2510/clubflow/actions/runs/47311223309) (83 pass, 1 fail) on `1503e83`, whose route 04 code was already there; this is not test-first evidence. **0 runs, regression red:** no CI run caught an assistant error; the test gate caught one locally (incident 3) |
| Build | Client compiles | Vite | `npm run build` (in `client/`) | Local; CI | Local: `4f484e4` (2026-11-18); CI: `000b6bd` (PR #89, 2026-12-01) | Never red in CI |
| Pre-commit hook | No commit on `main`, no `.env`, `node_modules/`, `client/dist/`, key-like strings, stray assistant Markdown; since `a14ea9f` (PR #169) no placeholder assertion, `.skip`, `.only` or `todo` in a test | `.githooks/pre-commit`; its own test `scripts/pre-commit.test.mjs` | `git config core.hooksPath .githooks` once, then every `git commit`; `node --test scripts/pre-commit.test.mjs` | Local | `856e2e4` (PR #127) | Refused a real commit on 2026-12-05: the first commit of `scripts/pre-commit.test.mjs` held a fixture key with the word "placeholder" next to `assert.fail(`; the key was renamed and recommitted as `626f1d4` (AI log P4-24127079-29). `scripts/pre-commit.test.mjs` itself was red at `626f1d4` and green at `7c8c7f4` |

CI: `.github/workflows/ci.yml` runs on every push and pull request. Job `client`: `npm ci`, `npm run format:check`, `npm run lint`, `npm run build`. Job `server`, with a `postgres:17` service: `npm ci --ignore-scripts`, `npm run format:check`, `npm run lint`, `npm test`. Added by `000b6bd` (PR #89) and `cc5470c`. First runs: 2026-12-01, during PA#4, so there is no PA#3 run. Not in CI yet: the client tests in `client/test/` and the hook test (incident 7). Actions page: https://github.com/NguyenTienMinh2510/clubflow/actions

Weakened gates: none. No test was skipped or deleted and no lint rule was turned off. One committed assertion was changed because the rule changed, not to get green: S5's `../../index.js` case asserted 400; since 2026-12-05 a real PDF with that name is stored under a server-made name, and since 2026-12-06 also when declared as `application/octet-stream` (new test `S5 a real PDF declared as application/octet-stream is stored under a UUID name`). Each change has a `## Changes` line in contract 04, a red commit before the fix (`3c9cc71`, `7a3c6b3`) and the decision on #109.

## 3. How to run them

From a clean clone:

```sh
git clone https://github.com/NguyenTienMinh2510/clubflow.git && cd clubflow && git checkout final
git config core.hooksPath .githooks              # the pre-commit gate
node --test scripts/pre-commit.test.mjs
cd client && npm ci && npm run format:check && npm run lint && npm run build && cd ..
cd server && npm ci --ignore-scripts
cp .env.example .env                              # then set DATABASE_URL and a long random JWT_SECRET
npm run format:check && npm run lint && npm test  # npm test seeds its own data
```

Database: an empty PostgreSQL 17 database, for example `docker run -d -p 5432:5432 -e POSTGRES_PASSWORD=<pw> postgres:17`, then set `DATABASE_URL` in `server/.env` in the form shown in `server/.env.example`. Environment variables (`server/.env.example`): `DATABASE_URL`, `JWT_SECRET` (no default; the server exits without them), `PORT` (3001), `APP_TODAY` (the demo time, `2026-10-20T10:00:00+07:00`), `UPLOAD_DIR`. To run the app: `npm run seed && npm start` in `server/`, then `npx vite preview` in `client/`. Output of these commands on tag `final`: `checks/gates-final.txt`. CI runs: `checks/ci-runs.png`.

## 4. Rules file timeline

Rules file: `CLAUDE.md` (`AGENTS.md` points tools to it). List: `git log --follow --format='%h %ad %s' --date=short -- CLAUDE.md`.

| Date | Commit | Change | Why |
|---|---|---|---|
| 2026-10-30 | `8563eed` | First rules file | PA#2 started; logged in `AI-LOG.md` (Commit: `8563eed`) |
| 2026-10-30 | `4b17053` | Full rules, per-member brief/log folders | Incident 2: one log per member, so no file can be removed as a "duplicate" of another; AI log P2-24127079-04 |
| 2026-10-30 | `292bf18` | Meeting decisions, shared sample data | Team meeting decision |
| 2026-10-30 | `ed53e39` | Git identity uses student email | Hand-in rule: the zip carries the Git identity, not the GitHub account |
| 2026-11-05 | `8fc9c2b` | Rules rewritten for the ClubFlow topic | Topic change; AI log P2-24127079-06 |
| 2026-11-05 | `b849024` | Project board and roadmap links | Team decision: tasks live on the GitHub board; AI log P2-24127079-07 (named in the commit) |
| 2026-11-05 | `e19f620` | Inter font and minimal style | Team design decision |
| 2026-11-09 | `ae8c130` | Lecturer's 07/11 notice; keep static design | Lecturer notice; `AI-LOG.md` decision dated 2026-11-07 |
| 2026-11-18 | `1d2404f` | Design skills and motion rules for `client/` | PA#3 rubric on animation and responsiveness |
| 2026-11-18 | `d027dac` | Rewritten for PA#3 (React, contract first, mock) | New milestone (PA#3 rubric) |
| 2026-11-18 | `d57a5c7` | PA#3 meeting prep reference | New milestone plan |
| 2026-11-18 | `2f4380f` | Project-wide rules, PA#2 instructions dropped | One rules file for the whole project instead of one per milestone |
| 2026-11-18 | `073c99a` | Team-facing docs in Vietnamese | Team decision; graded files stay in English |
| 2026-11-18 | `7c2ba45` | Product owner answers, business description v1.1 | Product owner answers |
| 2026-11-21 | `ecdb84f` | Branch + approved PR for every change to `main` | `AI-LOG.md` entry (one branch and one PR per issue) |
| 2026-11-21 | `6ef997d` | Cross-check by a different member, alongside PR review | AI log P3-24127079-03 |
| 2026-11-25 | `f9eaf83` | PA#3 hand-in and rubric evidence | PA#3 hand-in |
| 2026-12-01 | `ffa6faf` | The assistant lists pending reviews, fixes and merges | AI log P4-24127079-02 |
| 2026-12-01 | `540a587` | Team pre-commit hook required; `--no-verify` forbidden | AI log P4-24127079-05 |
| 2026-12-01 | `da0f9a8` | Next steps come from the session hook | AI log P4-24127079-06 |
| 2026-12-01 | `7ed5e77` | Server stack, commands and never list for PA#4 | PA#4 rubric (rules file needs the server part); AI log P4-24127079-12 |
| 2026-12-04 | `4582fdf` | The hook refuses placeholder assertions, `.skip`, `.only`, `todo` | Incident 8; AI log P4-24127079-27 |
| 2026-12-07 | `3ae25ec` | Current milestone changed from PA#3 to PA#4 and PA#5 | The opening line was out of date since 01/12; team decision on 07/12, found while scoring the PA#5 self-assessment |
| 2026-12-07 | `549f3fc` | Gate commands listed, the same as *How to run them* and CI | The rules file named only the server lint and test, not the formatter check or the client lint; team decision on 07/12 while checking the rules file against this file |

Rows that come from an incident: `4b17053` (incident 2) and `4582fdf` (incident 8). Rows that come from an AI log entry: every row naming one.

## 5. Self-review

### Incident 1 — PA#3: wrong page after switching accounts

- **What the assistant got wrong:** `953fa40` (C2 sign-in) kept the previous page after sign-out. An Executive signed out, an Applicant signed in, and the Applicant landed on `/executive` ("Not available for your role").
- **Check that caught it:** PR review with AI-assisted browser automation. While reviewing PR #55, Anh had Codex desktop drive headless Chromium/Playwright through sign-out and sign-in; the run reproduced the wrong page (`ai-log/pa3/AI-LOG-24127014.md`, P3-24127014-03). Not a maintained automated gate.
- **Fix:** `ae160ae` (go to the new account's home after sign-out), then `184d15f` (redirect a wrong role to its own home). Playwright check: six wrong-role pairs at 360/768/1280 (`ai-log/pa3/AI-LOG-24127079.md`, P3-24127079-17).
- **Rule added or why none:** none in `CLAUDE.md`: it already said that signing out clears the user and the token and that a role opening another role's route is blocked. The six wrong-role pairs became part of the browser check of the shared client.

### Incident 2 — PA#2: personal AI log deleted

- **What the assistant got wrong:** in `85b1129` it deleted Minh's `PA2-AI-LOG.md` as a duplicate without comparing the files. One entry was lost and three entries had wrong tool/date fields.
- **Check that caught it:** human. Minh's next request exposed the missing file (`ai-log/pa2/AI-LOG-24127079.md`).
- **Fix:** recovered with `git show a543465:PA2-AI-LOG.md` and merged into the personal log in `4b17053` (AI log P2-24127079-04).
- **Rule added or why none:** `4b17053` gives every member a log under `ai-log/` and the rules say that only the owner edits it, so no file is "a duplicate" of another; later the hook (`856e2e4`) refuses Markdown files an assistant creates outside the agreed folders.

### Incident 3 — PA#4: an inconsistent setup-lock test fixture

- **What the assistant got wrong:** the test written in `5dc7cc9` moved the interview date and offered windows to the next day but left interviewer availability on the previous day. It expected the application lock's 409, although field validation correctly rejected that inconsistent request with 400 first. The error was in the assistant-written test fixture, not a missing API lock.
- **Automatic gate that caught it:** the maintained project `npm test` gate on the implemented candidate `af6af47` unexpectedly reported 31/32 passing. Raw output is `brief/pa4/evidence/24127014-setup-api/setup-final-test.txt`, at `setup refuses valid date/window changes after applications without partial mutation`: actual 400, expected 409. This was a local automatic test run, not a claimed CI run or the deliberate pre-implementation 404 baseline.
- **Fix:** `b99ac36` moved the fixture's interviewer availability to the new date too. Every status, state-preservation and successful-control assertion stayed unchanged. The corrected complete run passed 32/32 (`setup-corrected-test.txt`). The original mistaken fixture remains in Git history; it was not rewritten or hidden.
- **Rule added or why none:** existing rules already prohibit weakening tests and define field validation before the application lock. No retrospective CLAUDE amendment was needed. The concrete correction makes a request structurally valid when testing a later state guard, while retaining both the negative assertion and valid control. See AI log P4-24127014-12; this dossier identifies a real assistant error caught by the existing test gate, not a manufactured red run.

### Incident 4 — PA#3: Close Applications disappeared after saving a working draft

- **What the assistant got wrong:** `a0a3c75` made the C3 Close section depend on the editable campaign's published status. Saving a working draft made Executive detail report draft status even while the public campaign still accepted applications, so Close disappeared after Save and reload.
- **Check that caught it:** Minh/Son first reported the behavior; the automatic browser regression committed in `d13978a` then reproduced it before the fix. `brief/pa3/evidence/c3/close-after-draft.cjs` asserted one Close control after Save and after reload and exited 1 with actual counts `[0,0]` instead of `[1,1]`. It used the built registered routes, actual sign-in/API and a fresh standard mock, without a route adapter or altered seed. This was a local automated regression, not a CI run. Provenance: `ai-log/pa3/AI-LOG-24127014.md`, P3-24127014-30.
- **Fix:** `3ddd97b` changed the Close eligibility check to the server's `acceptingApplications`, independently of working-draft status. The same regression then passed, including preservation of unpublished/public names and existing application data. Provenance: P3-24127014-31 and `brief/pa3/C3-verification-24127014.md`. This dossier entry verifies historical source/log records; it does not claim a new historical replay.
- **Rule added or why none:** no new shared rule was needed: `CLAUDE.md` already required server-derived lifecycle state. The concrete follow-up was the committed Save Draft/reload/Close regression. Keep it when changing campaign lifecycle behavior; do not force Publish merely to make Close available.

### Incident 5 — PA#2: native date fields lost their keyboard focus outline

- **What the assistant got wrong:** the campaign page introduced in `657a9bd` relied on the general focus styling, but keyboard focus inside native date segments did not always match the input's focus-visible state. At 360 px, two date-input tab stops had no computed outline.
- **Check that caught it:** the Codex-assisted B3 keyboard traversal in Edge/Playwright inspected focused controls at 360/768/1280. The two missing outlines were found during that automated accessibility check, not a claimed manual student DevTools inspection. Source: `ai-log/pa2/AI-LOG-24127014.md`, historical P4-24127014-01, titled B3 navigation fix and responsive pass. Its P4 prefix is the historical entry label inside the PA2 log, not evidence that this happened in course milestone PA4.
- **Fix:** `3216e7c` added a page-scoped `input[type="date"]:focus-within` outline in `css/index.css`. The recorded follow-up traversal reached 32/32 controls with no missing focus ring. A trial scroll-margin change did not fix native scrolling and was removed. The source diff and original log were inspected for this dossier; no new historical browser replay is claimed.
- **Rule added or why none:** existing keyboard/focus accessibility checks already covered this requirement. Retain the full keyboard traversal for native control segments at narrow widths; a general selector or a mouse click alone is insufficient evidence. No shared rules file was retrospectively edited.

### Incident 6 — PA#4: a results decision sent as an array crashed the server

- **What the assistant got wrong:** in `73d04ef` (route 07, M-6) Claude Code checked a decision with `Object.hasOwn(LABEL, String(item?.decision))`. `String(["pass"])` is `"pass"`, so `{"decision": ["pass"]}` passed validation; `pg` then sent the array as an SQL array literal, the `result_decisions` CHECK constraint refused it and the API answered `500 SERVER_ERROR` instead of the contract's indexed `400`.
- **Check that caught it:** AI-assisted PR review by Anh using Codex desktop. Its real-HTTP probe in Anh's review of PR #150 reproduced it on a separate Express/PostgreSQL server (valid PATCH 200, array PATCH 500, earlier decision kept by the rollback). The assistant's own R8 tests had only tried the wrong string `"maybe"`.
- **Fix:** regression test `3a36a79` committed red first (arrays, nested arrays, an object, a number, `null`, `"Pass"`, `"toString"` must all give 400 `rows[0].decision`, with a valid control and the earlier decision unchanged), then `19b88a5` accepts only `typeof decision === 'string'` with an allowed value. `npm test` 45/45. AI log P4-24127079-19.
- **Rule added or why none:** none in `CLAUDE.md` yet: one occurrence. The regression test stays. If a second route converts input with `String()` before checking it, add a lint rule or a shared validator rather than another sentence in the rules file.

### Incident 7 — PA#4: a late 401 from an old token signed out the new session

- **What the assistant got wrong:** in `7f2b887` (M-7) Claude Code made `api()` call the global sign-out handler for every 401 on a request that carried a token. It did not check that the token was still the one in use, so a slow 401 from before a new sign-in erased the newer, valid session and sent the user back to `/sign-in`.
- **Check that caught it:** AI-assisted PR review by Anh using Codex desktop. Its Chrome/Playwright race on the production build (Vite preview with the real Express/PostgreSQL server) in Anh's review of PR #151 reproduced it: rotate the JWT secret, hold the real 401 of Preview Campaign, sign in again, then release the old 401; the new session was removed. The assistant's own browser check had tried only one session (a forged token, then a fresh sign-in).
- **Fix:** regression test `43fdde8` committed red (`client/test/session.test.mjs`: a late 401 for an old token must not end the newer session; controls: a 401 on the current token still signs out with the server's reason, a 401 without a token ends nothing), then `952e71d` signs out only when the request's token equals the stored one (`client/src/lib/session.js`). Client tests 12/12.
- **Rule added or why none:** no rule-file line. The test covers the case. Open gap: CI does not run the client tests in `client/test/` yet, so this regression is only a local gate until a `client` test step is added to `.github/workflows/`.

### Incident 8 — PA#4: a placeholder `assert.fail` in the first commit of a written-first test

- **What the assistant got wrong:** in `622ccbe` (R3/R4 tests for route 04) OpenAI Codex committed `server/test/r3-r4-application-independence.test.js` with `assert.fail('PA5 human assertion is pending; …')` where Son's R4 assertion was to go. The rubric runs each test file as first committed against the final code, so that version always fails, and removing the guard later would count as weakening the test. Merging was still open at the time; the commit stays on the closed branch of PR #160.
- **Check that caught it:** no automated gate: CI was red for the expected reason, which hid it. It was noticed while Claude Code explained the rubric's *Not weakened* rule against the branch history (AI log P4-24127233-23), raised on #106 and confirmed by Minh there.
- **Fix:** `cfae0fd`, on a new branch, is the first commit of the test and already contains the assertion `assert.deepStrictEqual(afterA02, beforeA02, …)`; PRs #170–#174 replace #160 and #163–#166 (AI log P4-24127233-28). The assertion was written by Son with AI guidance **after** the implementation, so the rebuilt order is not the real development order. The lecturer was asked on Classroom (05/12, 00:01) and had not answered by 22:00 05/12; the team then merged the rebuilt chain, starting with #170 (`50086ef`), and recorded it on #106. On 7 December 2026 the lecturer accepted this: for *written first* and *not weakened* the marking takes the first commit of each test file on the new branches (PRs #170–#174); `622ccbe` never reached `main` and is not counted. The old branches and PRs stay for comparison, and the incident stays recorded in the AI log.
- **Rule added or why none:** a hook that refuses placeholder assertions and `.skip`/`.only`/`.todo` in test files, with a `CLAUDE.md` line, was added in PR #169 (`a14ea9f`, `4582fdf`; review fix `626f1d4` then `7c8c7f4`), merged as `6da1933`.

### Incident 9 — PA#4: the search length limit was counted after removing accents

- **What the assistant got wrong:** in `f2d9f22` (route 04 list, OpenAI Codex) the `q` limit of 100 code points was counted after NFD normalization had removed combining marks, so `a` followed by 100 combining accents counted as 1 and answered `200` instead of `400`.
- **Check that caught it:** a real-HTTP test written by the same assistant session while checking the contract's wording (AI-assisted, not a human review): `ffe0c74`, red with a valid control that answered 200 (`brief/pa4/evidence/24127233-p10/operations-red-output.txt`).
- **Fix:** `1503e83` counts the trimmed, whitespace-collapsed text before normalizing; the test passes. On the rebuilt branch the same pair is `58ebab5` then `b20867e` (PR #170).
- **Rule added or why none:** no rule-file line: one occurrence, and the regression test stays. Limits on text are checked on the input as sent, before any transformation.

### Incident 10 — PA#4: Vietnamese CV file names stored garbled

- **What the assistant got wrong:** route 04 (OpenAI Codex, PR #170) used Multer without setting the charset of file names, which Multer reads as latin1: `Đơn ứng tuyển Nguyễn An.pdf` was stored and shown garbled. The upload tests used ASCII names only.
- **Check that caught it:** the browser walk of the built client on the real server, written and run by Claude Code for #112 (`client/test/real-api-browser.cjs`). Then a server test, `4719470`, red.
- **Fix:** `d3f050a` sets `defParamCharset: 'utf8'` (PR #176).
- **Rule added or why none:** no rule-file line; the test covers it. Test data for uploads and names should include Vietnamese letters, as the project already requires Vietnamese people names.

### Incident 11 — PA#4: schedule tables unreadable at 360 and 768 px

- **What the assistant got wrong:** the shared stylesheet from `4f484e4` (PA#3 scaffold, Claude Code) put `overflow-wrap: anywhere` on `body` so long Vietnamese names would wrap. Tables inherit it, so the browser could squeeze every column to one character. With the real server's longer Conflict reasons, the C8/C9 tables at 360 and 768 px read "09:0 0– 09:2 0" and "Room B (Conf erenc e". Every earlier check only asserted "no horizontal overflow", which this layout passed.
- **Check that caught it:** the M-8 integration walk on the built client and the real server (Claude Code, run for #122), by looking at its 360/768 screenshots, not by an assertion.
- **Fix:** `146ece0` (branch `client/121-real-api`): tables wrap at word breaks, row headers may wrap, cells keep room for a whole word and a reason has a readable width; a wide table scrolls inside its own frame. The three browser scripts (C1/C3/C4 11/11, C5–C7/C10 34/34, C2/C8/C9/C11 9/9) passed again.
- **Rule added or why none:** no rule-file line; `CLAUDE.md` already requires wide tables to scroll in their own frame. The gap is in the check: "no horizontal overflow" does not prove a table is readable. Screenshots at 360 px are looked at, not only asserted.

### Incident 12 — PA#4: Save Changes accepted the same application twice

- **What the assistant got wrong:** `a156b36` (route 05 PATCH, Claude Code) checked each row of `rows[]` on its own. Two rows for the same application were both accepted, so one PATCH could keep the first and silently overwrite it with the second. Separately, a NUL character in any value reached PostgreSQL and answered `500` instead of `400`.
- **Check that caught it:** Son's X2 cross-check of Minh's steps on `main` (AI-assisted, real HTTP), findings 1 and 2 on #113.
- **Fix:** regression tests in `server/test/schedule.test.js` and `server/test/foundation.test.js`, then the duplicate check in `schedule.js` and a `22021`/`22P05` branch in `errors.js` mapping PostgreSQL's "cannot store this character" to `400`; PR #182 (`75c6b8e`). AI log P4-24127079-28.
- **Rule added or why none:** no rule-file line. The tests stay, and the error mapping lives in the shared `errorHandler`, so every route gets it.

## 6. Human gates

| Step that one command cannot undo | Who | Where it is recorded |
|---|---|---|
| Merge into `main` | The PR author, after one approval from another member | GitHub PR; merge commits only (repository settings) |
| Reset and seed a shared or demo database; change `db/schema.sql` | Minh (owner of the schema) | Commit author of `db/schema.sql`; `CLAUDE.md` never list ("never change the schema outside `db/schema.sql`") |
| Upload a CV | Anyone, only PDFs the team made itself, never a real student's CV | `CLAUDE.md` never list; seed uses `mock/data/cv.pdf` |
| Push to GitHub | The member at the keyboard, after saying which remote and branch; agents need `ALLOW_AGENT_PUSH=1` for that one push | `~/.githooks`; AI log entries name each push the member allowed |
| Tag `final`, build the two zips, submit on Classroom | Minh, with the team's agreed total | Tag author; Classroom submission history |
| Early Close Applications on shared demo/release data | Anh owns the C3 check; the Executive must explicitly confirm the target campaign and intention to stop intake | C3 confirmation flow and campaign contract 02. Student-run walkthrough/evidence still pending; no manual completion is claimed here. |
| Merge a branch whose test history was rebuilt (#170–#174) | Son, the PR author, after Minh's approval; the team waited for the lecturer until 22:00 05/12, then decided to merge; the lecturer accepted this on 07/12 (incident 8) | #106 |
| Change a committed test assertion because the rule changed (S5 `index.js` case, declared type) | Son with Minh's decision; a `## Changes` line in contract 04 and an AI log entry | #109 |

Work we did not give the assistant: Pham Nhut Anh authored the assertion `assert.equal(injected.status, 404);` and its explanation in chat on 2026-12-03 (Prompt 6; AI log P4-24127014-14). The assertion is copied verbatim into `server/test/s1-campaign-setup.test.js`. Codex wrote the surrounding harness, inserted the supplied line and ran it; only the assertion/explanation authoring is the non-delegated contribution. No manual browser check or authorship of the entire test is claimed.

## 7. What we would change

The first gate we would build next time is the end-to-end browser walk of the built client on the real server, run in CI on every pull request. Our cheapest gates (formatter, linter, build) never caught a real assistant error; the errors that mattered were found by running the product: a wrong page after switching accounts (incident 1), a late 401 ending a new session (incident 7), garbled Vietnamese file names (incident 10) and unreadable schedule tables at 360 px (incident 11). Each was found by a browser script someone ran by hand, late, on one branch. The scripts now exist (`client/test/real-api-browser.cjs`, the M-8 walk), but they still run only locally; started from the first screen, they would have caught these issues when they were written.
