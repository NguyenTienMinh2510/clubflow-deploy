# Self-assessment — PA#5

Submitted by:
- 24127014 — Phạm Nhựt Anh
- 24127079 — Nguyễn Tiến Minh
- 24127233 — Nguyễn Trường Sơn

Draft of 7 December 2026, written on main `faa260a` and the open hand-in PRs. The harness is described in `HARNESS.md`; this report points to its sections. The PA#4 self-assessment is the version of this file at tag `pa4`.

Total we claim: 90 / 100. Enter the same total in the submission ZIP name.

| Criterion | Max | We claim | Evidence |
|---|---:|---:|---|
| 1. The rules file and its history | 15 | 14 | `CLAUDE.md` (the file `AGENTS.md` points to) holds the stack, the commands (the same as `HARNESS.md` → *How to run them*), the conventions and a ClubFlow *never* list, including the server's. `HARNESS.md` → *Rules file timeline* has 22 rows from 2026-10-30 to 2026-12-04. Two rows come from incidents: `4b17053` (incident 2) and `4582fdf` (incident 8). Most other rows name an AI log entry. The opening line named PA#3 as the current milestone until `3ae25ec` (07/12), now a row in the timeline. We hold back one point because the file takes longer than two minutes to read. |
| 2. Gates that run and can fail | 25 | 21 | Formatter (`npm run format:check`), linter (`npm run lint`), test (`npm test` in `server/`) and build each have one command. `.github/workflows/ci.yml` runs the same commands on every push and pull request, with a `postgres:17` service. `HARNESS.md` → *The gates* names the commit that added each gate and a red run or commit. The test gate failed in 18 CI runs, classified in `HARNESS.md`; the formatter failed locally on 4 files; the server linter failed at `2477047` (exit 1, no file to lint yet) and passed from `3046ddd`. `checks/ci-runs.png`: the Actions page for 2 December 03:10–15:57 UTC, with R1's red runs #27 and #28 (`71e071b`, test before the code) and the green run #41 of PR #140 that implements R1. `checks/gates-final.txt`: every gate on a fresh clone from GitHub, in CI's order, run on `dc0bdf4` (07/12 15:52): all eight steps exit 0, `npm test` 110 pass, 0 fail, 0 skipped. `final` is the merge commit of #198; the only change after `dc0bdf4` is this file and this line. No test was skipped or deleted and no lint rule was turned off; S5's assertion changed with the rule (`HARNESS.md` → *Weakened gates*). We claim the top of the 15–21 band: CI runs the same commands as the local gates and went red then green (runs #27 and #28 on `71e071b`, green run #41 of PR #140). We do not claim 22–25: the client linter and the build never went red in any commit of the branches still on GitHub (we ran `oxlint` and `vite build` on every client snapshot since 2026-11-18); the server linter's only red was before there was any file to lint, and it never caught an assistant error; the formatter's red was only local; and CI started on 2026-12-01, so every CI run belongs to one milestone. |
| 3. Self-review | 25 | 24 | `HARNESS.md` → *Self-review*: 12 incidents from three milestones (PA#2: 2, 5; PA#3: 1, 4; PA#4: 3, 6–12). Each one gives what the assistant got wrong, the check that caught it, the fixing commit, and the rule added or why none was needed. An automatic gate caught incident 3: `npm test` reported 31/32 on `af6af47`, and the fixture was corrected in `b99ac36`. We hold back one point because most catches were AI-assisted reviews or walks, not gates in CI. |
| 4. `AI-LOG.md` for the whole project | 20 | 17 | One `AI-LOG.md` at the root, with PA#2 (phases 1–6) and PA#3 in order and the entries submitted in those zips unchanged. `## PA4` gathers the three members' entries from `ai-log/pa4/` (merged in #193, `a30473f`, tag `pa4`: Anh 37 entries, Minh 33, Sơn 41). *Changed* and *Rejected* name commits, for example P4-24127079-31/32 (errors caught in review) and P4-24127233-28 (the rebuilt chain). Every member has entries in every milestone. We hold back three points because some entries say "Rejected: Nothing" without the checks behind it, and the PA#4 part is merged only at hand-in. |
| 5. Human gates | 10 | 10 | `HARNESS.md` → *Human gates* lists eight steps that one command cannot undo, who does each and where it is recorded: merging into `main`, reseeding and the schema, CV uploads, pushes (`ALLOW_AGENT_PUSH=1`), tag and zips, early close, the rebuilt test chain (#106) and the S5 rule change (#109). Work we did not give the assistant: Anh's S1 assertion (AI log P4-24127014-14); the PA#2 W3C check by hand (`Tool: none`, AI log P5-24127079-02 in `ai-log/pa2/`). No secret was ever committed: `git log --all -p` finds only the made-up test string of AI log P4-24127079-05 (#124). That string is made-up test data (user `u`, password `secret`, host `h`) that works nowhere, so by the rubric's definition it is not a secret. |
| 6. Harness commit history | 5 | 4 | Each change to `CLAUDE.md`, the hook, the CI file and the AI logs is its own commit with a message that says what changed and why, for example `4582fdf` (hook refuses placeholders, incident 8) and `cc5470c` (server job in CI). We hold back one point because `HARNESS.md` itself was filled mostly on 5–7 December. |
| **Total** | **100** | **90** | |

## What we did not manage

- **Linters and build never failed** on a real error in any commit, so those gates have no red run of their own. We did not make one on purpose.
- **CI from one milestone only.** The workflow was added on 2026-12-01, after the PA#3 hand-in, so the CI history starts in PA#4.
- **Few catches by gates.** Most assistant errors were found by AI-assisted reviews, browser walks and cross-checks (incidents 1, 6, 7, 10–12), not by a gate in CI. Only incident 3 was caught by `npm test`.
- **The rebuilt test chain.** The R3/R4 test history was rebuilt after the code (incident 8, #106).

## What we would do differently

Build the end-to-end browser walk of the built client on the real server as a CI gate in the first week, as `HARNESS.md` → *What we would change* says. Turn on the pre-commit hook for placeholder assertions before the first test is written.
