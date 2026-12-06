# 5 December 2026, evening — targeted checks (AI-run, Claude Code)

Not a human run. PostgreSQL 17, a new cluster, one database and upload folder per use, `APP_TODAY=2026-10-20T10:00:00+07:00`.

## X2 findings on main `75c6b8e` (#113, fixed by #182)

`node x2fix.mjs <main>/server x2fix.json`, with `DATABASE_URL`, `JWT_SECRET`, `UPLOAD_DIR`, `PORT`, `APP_TODAY` set. The script reseeds the database, starts `src/server.js` and sends real HTTP. `x2fix.json`: 8/8 PASS.

- R6: a PATCH naming A03 twice (different times; identical rows) answers 400 on `fields["rows[1].applicationId"]`; every public table and `GET …/schedule` are unchanged. Control: the same row once is saved.
- S1: the four NUL inputs of the original run answer 400 `VALIDATION_ERROR` instead of 500; tables unchanged; the server still answers.
- The two regression tests of #182 (`--test-name-pattern="X2 finding"` on `foundation.test.js` and `schedule.test.js`): 2 pass, 0 fail.

Not checked: route 04 is not on main, so changes to applications after Confirm and S1 on application search, filter and sort stay open. R5, R7, S2, S3 and the rest of X2 were not run again.

## Re-review of #162 at `f5046e1` (candidate `1503e83`)

| Run | Runner of `f5046e1` | Runner of `cad6a47` |
|---|---|---|
| Unchanged candidate | 20/20 | 20/20 |
| Refusal also changes A01's note | fails | 20/20 |
| Refusal also deletes one window row of A02 | fails | 20/20 |
| Refusal also appends bytes to an uploaded file | fails | 20/20 |

The three faults were a temporary middleware in the worktree's `app.js`, removed afterwards. Each fails at the assertion `full application/window rows and file hashes`.

## Re-review of #183 at `4ea03b6`

`node --test scripts/pre-commit.test.mjs` on `7c8c7f4`: 5 pass, 0 skipped; `sh -n .githooks/pre-commit` passes.
