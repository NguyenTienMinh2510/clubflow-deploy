# X2 by hand (#113) — step by step

Everything runs on a private PostgreSQL cluster (port **54750**) and a detached worktree of `main` under `.local-test/x2-hand/`. Your own database and `server/.env` are never read. Run the scripts only from the folder made in step 0. Do not run `npm run seed` anywhere else for this check.

Rehearsed by Claude Code on `main` `0d00fd5` on 2026-12-05. The check counts as yours only if you run it and read the answers yourself.

## 0. Once (Git Bash, any terminal)

```sh
cd "D:/HCMUS/HK7/PTUDW/Project ClubFlow/clubflow"
git fetch origin
git worktree add --detach .local-test/x2-guide origin/docs/114-son-day05-records
cd .local-test/x2-guide/brief/pa4/evidence/24127233-x2
bash setup.sh
```

Expect the last line `ready: <commit of main> …`. Write that commit down. If the terminal seems stuck after PostgreSQL starts, open a new one; do not pipe `setup.sh` into another command.

## 1. Two terminals, both in `.local-test/x2-guide/brief/pa4/evidence/24127233-x2`

- **Terminal 1:** `bash server.sh` — reseeds the private database and serves on `http://localhost:3011`. The line `serving postgres://x2hand@127.0.0.1:54750/x2hand` must appear; if it shows another database, stop.
- **Terminal 2:** `bash manual.sh <block>`.

"Fresh seed" below means: Ctrl+C in terminal 1, then `bash server.sh` again.

## 2. The checks, in this order

| # | Fresh seed? | Terminal 2 | Pass when |
|---|---|---|---|
| R5 | yes | `bash manual.sh r5` | `201`, draft. Rows only for A01–A08 (no A12/A13). Each interviewer matches the position (`p-content`→`u-int-content`, `p-comms`→`u-int-comms`, `p-events`→`u-int-events`). No two rows share a room and time. A01 and A02 are at different times. A08 is `unassigned` with a reason |
| R7 refused | no | `bash manual.sh r7` | `409` naming: applications still open, A12, A13, A08 |
| R6 | yes, then `r5` | `bash manual.sh r6` | A01 and A02 `conflict` and each names the other; then a shared interviewer is a conflict (A01/A03); then a shared room is a conflict (A06/A07). Last request: contract says refuse (`400`); the AI run saw `200` |
| R7 confirmed | yes | `bash manual.sh r7ok` | close `200`, generate `201`, confirm `200` with `confirmed`; then all three changes answer `409` "confirmed and read-only" |
| S1 | no | `bash manual.sh s1` | three sign-ins fail (`401`, `401`, `400`), users count is 16. NUL byte: the AI run saw `500` (should be 4xx) |
| S2 | server may stay up | `bash manual.sh s2` | only `server/.env.example` in the env list; every "secret-looking" line is a random, test, CI or EXAMPLE value or a quoted pattern — read them; start without `JWT_SECRET` prints `Missing environment variable(s): JWT_SECRET` and `exit code 1` |
| S3 | no | `bash manual.sh s3` | no `Access-Control-Allow-Origin` line in either answer |

Limits, to write in your comment: `r7ok` sets A08, A12, A13 to rejected with SQL because the screening route is not on `main` yet; refusal of application changes after Confirm and S1 on application search/filter/sort cannot be checked on `main` until #170–#174 are merged.

## 3. Finish

Ctrl+C in terminal 1, then:

```sh
"C:/Program Files/PostgreSQL/17/bin/pg_ctl.exe" -D "D:/HCMUS/HK7/PTUDW/Project ClubFlow/clubflow/.local-test/x2-hand/pg" stop
```

## 4. Record on #113 (your own words and results)

```
X2 chạy tay — <ngày giờ>, main <commit>
R5: PASS/FAIL — thấy gì
R6: PASS/FAIL — …
R7: PASS/FAIL — … (phần chưa kiểm được: …)
S1: PASS/FAIL — …
S2: PASS/FAIL — …
S3: PASS/FAIL — …
Công cụ: lệnh trong GUIDE.md do Claude Code soạn; Sơn tự chạy và đọc kết quả.
```
