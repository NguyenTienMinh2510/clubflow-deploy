# What Sơn runs by hand to finish X2 (#113)

The AI run in this folder (`x2-rest.json`: 42/42 on main `da93563`) is **not** Sơn's own check. #113 says "gửi tay", so close it only after you send these requests yourself and read the answers. Use the private server of `../24127233-x2/GUIDE.md` (steps 0 and 1: `bash setup.sh`, then `bash server.sh`; it serves on `http://localhost:3011`; checkout of current `main`, not the old worktree). Write down the `main` commit that `setup.sh` prints.

Git Bash, terminal 2, after a fresh `bash server.sh`:

```sh
B=http://localhost:3011
login() { curl -s -X POST $B/api/auth/login -H 'Content-Type: application/json' -d "{\"email\":\"$1@clubflow.test\",\"password\":\"$1-demo\"}" | sed 's/.*"token":"\([^"]*\)".*/\1/'; }
X=$(login exec); Bn=$(login studentb)
```

| # | Request | Pass when |
|---|---|---|
| S1 sort | `curl -i -H "Authorization: Bearer $X" "$B/api/applications?campaignId=sab-2026&sortBy=id%20desc"` | `400`, `fields.sortBy` |
| S1 search | `curl -i -H "Authorization: Bearer $X" "$B/api/applications?campaignId=sab-2026&q=%27%20OR%201%3D1%20--"` | `200`, `"applications":[]` (the quote does not widen the result). Then `q=Linh` returns one row |
| S1 NUL | `curl -i -H "Authorization: Bearer $X" "$B/api/applications/%00"` | `400` `VALIDATION_ERROR`, not `500` |
| R7 prepare | as `exec`: `PATCH /api/applications/A12/screening` `{"status":"shortlisted"}`, same for A13 `rejected`, then close intake, `PUT` interview-setup, `POST …/schedule/generate`, `POST …/schedule/confirm` (the steps of `x2-rest.mjs`, section "R7") | confirm `200` |
| R7 refused | `curl -i -X PATCH -H "Authorization: Bearer $X" -H 'Content-Type: application/json' -d '{"note":"x"}' $B/api/applications/A01/note`; same for `…/A01/screening` with `{"status":"shortlisted"}`; a new `POST /api/applications` as studentB | each `409`; read `GET /api/applications/A01` afterwards: note unchanged |

Then comment on #113 in your own words: who ran it (you), the `main` commit, each result, and that the 42 checks in `x2-rest.json` were run by Claude Code. Finally stop the private PostgreSQL (`pg_ctl … stop`, step 3 of the old guide).
