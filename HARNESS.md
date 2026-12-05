# ClubFlow — Harness

The rules, gates and human checks around the AI assistants we used to build ClubFlow. Every claim below points to a commit, a CI run or an AI log entry. If this file and the Git history disagree, the history is right.

## 1. Team

| Name | Student ID | Built | Harness work |
|---|---|---|---|
| Phạm Nhựt Anh | 24127014 | PA3 C1/C3/C4; PA4 campaign/setup work in progress | Contracts 02/03, assigned gate reviews, incidents 3/4/5; R1 contribution prepared |
| Nguyễn Trường Sơn | 24127233 | PA3 C5/C6/C7/C10; PA4 contracts 04/06, routes and tests for R2–R4, R8 assessment, S4, S5, client on the real API | Contracts 04/06, tests for assigned rules, PR reviews of Anh, X2 cross-check preparation, incidents 8/9/10 |
| Nguyễn Tiến Minh | 24127079 | TODO | Rules file, CI, this file |

## 2. The gates

| Gate | Checks | Tool | Command | Runs where | Added in | Red run / commit |
|---|---|---|---|---|---|---|
| Formatter | TODO | `prettier` | `npm run format:check` | TODO | TODO | TODO |
| Linter (client) | JS/JSX errors | `oxlint` | `npm run lint` (in `client/`) | Local; CI | Local: `4f484e4` (2026-11-18); CI: `000b6bd` (PR #89, 2026-12-01) | TODO |
| Linter (server) | TODO | `oxlint` | `npm run lint` (in `server/`) | TODO | TODO | TODO |
| Test | Business rules R1–R8, S1–S5 over real HTTP | `node:test` | `npm test` (in `server/`) | TODO | TODO | TODO |
| Build | Client compiles | Vite | `npm run build` (in `client/`) | Local; CI | Local: `4f484e4` (2026-11-18); CI: `000b6bd` (PR #89, 2026-12-01) | TODO |
| Pre-commit hook | No commit on `main`, no `.env`, `node_modules/`, `client/dist/`, key-like strings, stray assistant Markdown | `.githooks/pre-commit` | `git config core.hooksPath .githooks` once, then every `git commit` | Local | `856e2e4` (PR #127) | TODO |

CI: `.github/workflows/ci.yml` (PR #89) runs `npm ci`, `npm run lint`, `npm run build` in `client/` on every push and pull request. First runs: 2026-12-01, during PA#4, so there is no PA#3 run. Actions page: https://github.com/NguyenTienMinh2510/clubflow/actions

Weakened gates: none. TODO: if a gate is ever loosened (skipped test, disabled rule), record the reason and commit here.

## 3. How to run them

From a clean clone:

```sh
# TODO: confirm once server/ exists
cd client && npm ci && npm run lint && npm run build
cd ../server && npm ci --ignore-scripts && npm run seed && npm run format:check && npm run lint && npm test
```

Database: TODO. Environment variables: TODO (see `.env.example`). Output of these commands on tag `final`: `checks/gates-final.txt`. CI runs: `checks/ci-runs.png`.

## 4. Rules file timeline

Rules file: `CLAUDE.md` (`AGENTS.md` points tools to it). List: `git log --follow --format='%h %ad %s' --date=short -- CLAUDE.md`.

| Date | Commit | Change | Why |
|---|---|---|---|
| 2026-10-30 | `8563eed` | First rules file | PA#2 started; logged in `AI-LOG.md` (Commit: `8563eed`) |
| 2026-10-30 | `4b17053` | Full rules, per-member brief/log folders | TODO |
| 2026-10-30 | `292bf18` | Meeting decisions, shared sample data | Team meeting decision |
| 2026-10-30 | `ed53e39` | Git identity uses student email | TODO |
| 2026-11-05 | `8fc9c2b` | Rules rewritten for the ClubFlow topic | Topic change; TODO link AI log entry |
| 2026-11-05 | `b849024` | Project board and roadmap links | TODO |
| 2026-11-05 | `e19f620` | Inter font and minimal style | TODO |
| 2026-11-09 | `ae8c130` | Lecturer's 07/11 notice; keep static design | Lecturer notice; `AI-LOG.md` decision dated 2026-11-07 |
| 2026-11-18 | `1d2404f` | Design skills and motion rules for `client/` | TODO |
| 2026-11-18 | `d027dac` | Rewritten for PA#3 (React, contract first, mock) | New milestone (PA#3 rubric) |
| 2026-11-18 | `d57a5c7` | PA#3 meeting prep reference | TODO |
| 2026-11-18 | `2f4380f` | Project-wide rules, PA#2 instructions dropped | TODO |
| 2026-11-18 | `073c99a` | Team-facing docs in Vietnamese | TODO |
| 2026-11-18 | `7c2ba45` | Product owner answers, business description v1.1 | Product owner answers |
| 2026-11-21 | `ecdb84f` | Branch + approved PR for every change to `main` | `AI-LOG.md` entry (one branch and one PR per issue) |
| 2026-11-21 | `6ef997d` | Cross-check by a different member, alongside PR review | TODO |
| 2026-11-25 | `f9eaf83` | PA#3 hand-in and rubric evidence | TODO |

TODO: at least two rows must come from an incident in section 5 or an AI log entry.

## 5. Self-review

### Incident 1 — PA#3: wrong page after switching accounts

- **What the assistant got wrong:** `953fa40` (C2 sign-in) kept the previous page after sign-out. An Executive signed out, an Applicant signed in, and the Applicant landed on `/executive` ("Not available for your role").
- **Check that caught it:** PR review with AI-assisted browser automation. While reviewing PR #55, Anh had Codex desktop drive headless Chromium/Playwright through sign-out and sign-in; the run reproduced the wrong page (`ai-log/pa3/AI-LOG-24127014.md`, P3-24127014-03). Not a maintained automated gate.
- **Fix:** `ae160ae` (go to the new account's home after sign-out), then `184d15f` (redirect a wrong role to its own home). Playwright check: six wrong-role pairs at 360/768/1280 (`ai-log/pa3/AI-LOG-24127079.md`, P3-24127079-17).
- **Rule added:** TODO (rule or test, or why none is needed).

### Incident 2 — PA#2: personal AI log deleted

- **What the assistant got wrong:** in `85b1129` it deleted Minh's `PA2-AI-LOG.md` as a duplicate without comparing the files. One entry was lost and three entries had wrong tool/date fields.
- **Check that caught it:** human. Minh's next request exposed the missing file (`ai-log/pa2/AI-LOG-24127079.md`).
- **Fix:** recovered with `git show a543465:PA2-AI-LOG.md` and merged. TODO: fix commit hash.
- **Rule added:** TODO.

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
- **Fix:** `cfae0fd`, on a new branch, is the first commit of the test and already contains the assertion `assert.deepStrictEqual(afterA02, beforeA02, …)`; PRs #170–#174 replace #160 and #163–#166 (AI log P4-24127233-28). The assertion was written by Son with AI guidance **after** the implementation, so the rebuilt order is not the real development order. Whether the lecturer accepts this is still open on #106.
- **Rule added or why none:** a hook that refuses placeholder assertions and `.skip`/`.only`/`.todo` in test files, with a `CLAUDE.md` line, is proposed in PR #169 (`a14ea9f`, `4582fdf`); not merged when this was written.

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

## 6. Human gates

| Step that one command cannot undo | Who | Where it is recorded |
|---|---|---|
| Merge into `main` | The PR author, after one approval from another member | GitHub PR; merge commits only (repository settings) |
| TODO (reset/seed DB, `schema.sql` change) | TODO | TODO |
| TODO (tag `final`, zip, submit) | TODO | TODO |
| Early Close Applications on shared demo/release data | Anh owns the C3 check; the Executive must explicitly confirm the target campaign and intention to stop intake | C3 confirmation flow and campaign contract 02. Student-run walkthrough/evidence still pending; no manual completion is claimed here. |
| Merge a branch whose test history was rebuilt (#170–#174) | Son, the PR author, only after Minh's approval **and** the lecturer's answer | #106 |
| Change a committed test assertion because the rule changed (S5 `index.js` case) | Son decides with Minh; needs a `## Changes` line and an AI log entry | #109 (open) |

Work we did not give the assistant: Pham Nhut Anh authored the assertion `assert.equal(injected.status, 404);` and its explanation in chat on 2026-12-03 (Prompt 6; AI log P4-24127014-14). The assertion is copied verbatim into `server/test/s1-campaign-setup.test.js`. Codex wrote the surrounding harness, inserted the supplied line and ran it; only the assertion/explanation authoring is the non-delegated contribution. No manual browser check or authorship of the entire test is claimed.

## 7. What we would change

TODO
