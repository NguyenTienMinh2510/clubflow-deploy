# ClubFlow — Back end (PA#4)

The Express server behind ClubFlow: `server/`, PostgreSQL 17, JWT sign-in. It serves the contract in `docs/api/`. Required sections follow `docs/pa4/PA4-rubric-express-back-end.pdf` → *What `BACKEND.md` must contain*. Rows marked TODO are still being written by their owner.

## 1. Team

| Name | Student ID |
|---|---|
| Phạm Nhựt Anh | 24127014 |
| Nguyễn Tiến Minh | 24127079 |
| Nguyễn Trường Sơn | 24127233 |

## 2. How to run it

Database: PostgreSQL 17 (tested on 17.11). Node.js 22. No other service; nothing reaches the network.

```sh
cd server
npm ci --ignore-scripts
cp .env.example .env        # then set DATABASE_URL and a long random JWT_SECRET
npm run seed                # drops and recreates every table, then loads the demo data
npm start                   # http://localhost:3001/api
npm test                    # in another terminal; tests reseed the database themselves
```

`server/.env.example`, one line per variable:

| Variable | What it is |
|---|---|
| `PORT` | Port the API listens on (`3001`) |
| `DATABASE_URL` | PostgreSQL connection string; the only way the server finds the database |
| `JWT_SECRET` | Signs and checks tokens. No default: without it the server exits with a message (S2) |
| `UPLOAD_DIR` | Folder for uploaded CVs, relative to `server/` (`uploads`); outside `server/src/`, never committed |
| `APP_TODAY` | The demo's "now" (`2026-10-20T10:00:00+07:00`). Every rule that compares a date with today reads it, never the machine clock. One value for every contract file and the whole C1–C11 walk: applications are open at this moment |

The front end: `cd client && npm ci && npm run build && npx vite preview`; `/api` is forwarded to `http://localhost:3001`.

## 3. Demo accounts

| Name in examples | Role | E-mail | Password |
|---|---|---|---|
| exec | Executive | exec@clubflow.test | exec-demo |
| studentA | Applicant (A01 Content, A02 Communications) | studenta@clubflow.test | studenta-demo |
| studentB | Applicant (A13 Event Operations) | studentb@clubflow.test | studentb-demo |
| int-content | Interviewer for Content | int-content@clubflow.test | int-content-demo |
| int-comms | Interviewer for Communications | int-comms@clubflow.test | int-comms-demo |
| int-events | Interviewer for Event Operations | int-events@clubflow.test | int-events-demo |

No person is both an applicant and an interviewer. The seed's internal screening note on A01 reads: "Check portfolio examples at interview."

## 4. Data model

The schema is `server/db/schema.sql`, the only place tables are defined. IDs are the contract's text IDs.

| Table | Main fields | Links |
|---|---|---|
| `users` | `id`, `name`, `email` (unique), `password_hash` (bcrypt), `role` (executive, applicant, interviewer), `student_id`, `faculty`, `phone` | — |
| `campaigns` | `id`, `name`, `description`, `opens_at`, `closes_at`, `status` (draft, published), `closed_early_at`, `working_draft` (jsonb), `interview_date`, `slot_minutes` (15, 20, 30) | — |
| `positions` | `id`, `title`, `department`, `quota`, `sort_order` | `campaign_id` → campaigns |
| `interview_windows` | `id`, `starts_at`, `ends_at` | `campaign_id` → campaigns |
| `rooms`, `campaign_rooms` | room catalogue; the campaign's selected rooms | `campaign_rooms` → campaigns, rooms |
| `interviewer_positions`, `interviewer_availability` | which positions an interviewer covers; when they are free | → campaigns, users, positions |
| `applications` | `id`, `status` (submitted, shortlisted, rejected), `rejection_reason`, `email`, `phone`, `statement`, `cv_file_name`, `cv_size_bytes`, `cv_path`, `note` (private) | → campaigns, positions, users; `UNIQUE (applicant_id, position_id)` (R3) |
| `application_windows` | the windows an applicant chose | → applications, interview_windows |
| `schedules` | one per campaign: `status` (none, draft, confirmed), `params`, `confirmed_at` | → campaigns |
| `interviews` | `id` (`I-<application id>`), `status` (proposed, conflict, unassigned), `starts_at`, `ends_at`, `reason` | → campaigns, applications (unique), users (interviewer), rooms |
| `assessments` | one per interview: `comment`, three optional 1–5 scores, `recommendation`, `submitted_at` | → interviews (unique), users |
| `results`, `result_decisions` | per campaign: `status` (unpublished, published), `published_at`; per application: `decision` (pass, fail) | → campaigns; → applications |
| `notifications` | `id` (`N-<application id>`), `message`, `created_at` | → users (applicant), applications |

## 5. Rules and checks

Each check runs on a freshly seeded server (`npm run seed`, `npm start`). Where it needs a state the seed does not have, its first requests create that state through the API. Test files are in `server/test/`; `npm test` runs them all.

| Rule | Where the server enforces it | Test that proves it |
|---|---|---|
| R1 | `src/campaign-validation.js` (`validateCampaign`), `src/routes/campaigns.js` (publish), `src/data/campaigns.js` (`writeCampaign`) | `r1-campaign-publish.test.js`: `R1 publish with a missing title returns 400 and the campaign stays draft`, `R1 closing date before opening date returns 400`, `R1 position with no quota returns 400` (each refusal leaves the working draft and the public version unchanged, then a valid Publish returns 200) |
| R2 | TODO (Sơn) | TODO |
| R3 | TODO (Sơn) | TODO |
| R4 | TODO (Sơn) | TODO |
| R5 | `src/schedule.js` (`generateRows`, `slotProblems`), `src/routes/schedule.js` (generate) | `schedule.test.js`: `R5 only shortlisted applications are scheduled`, `R5 an interviewer from another position is never assigned`, `R5 one room never holds two interviews at once`, `R5 a student never has two overlapping interviews`, `R5 an application that cannot be placed is Unassigned with a reason` |
| R6 | `src/schedule.js` (`markConflicts`), `src/routes/schedule.js` (PATCH) | `schedule.test.js`: `R6 moving A01 and A02 to 09:00–09:20 makes both Conflict naming each other`, `R6 one interviewer twice at once is a Conflict`, `R6 one room twice at once is a Conflict`, `Save Changes refuses the same application twice and changes nothing (X2 finding 1)` |
| R7 | `src/schedule.js` (`confirmProblems`), `src/routes/schedule.js` (confirm), `src/data/schedule.js` (`assertNotConfirmed`, called by every write to a campaign, setup, application or schedule) | `confirm.test.js`: `R7 confirm is refused with 409 naming the applications …` (three tests), `R7 Approve & Confirm Schedule makes the schedule read-only`, `R7 assertNotConfirmed lets a write through before Confirm and refuses it with 409 after` |
| R8 (assessment) | TODO (Sơn) | TODO |
| R8 (results) | `src/routes/results.js` | `results.test.js`: `R8 the executive records Pass or Fail per application`, `R8 the applicant sees only their own result and notification after publish`, `R8 two Publish Results at the same time publish once` |
| S1 | Every query takes values as `$1, $2 …` (`src/db.js`); sort and filter field names come from allow-lists. Campaign and setup SQL (`src/data/campaigns.js`, `src/data/interviewSetup.js`) is fixed text with positional parameters; contracts 02/03 have no search, filter or sort parameter | `auth.test.js`: `S1 sign-in with ' OR '1'='1 fails`; `s1-campaign-setup.test.js`: `S1 injected campaign identifiers stay literal data and cannot select another campaign`, `S1 campaign text with SQL syntax is stored as text without changing the public record`; `foundation.test.js`: `a NUL character in a value answers 400, not 500 (X2 finding 2)`; TODO: 04 (Sơn) |
| S2 | `src/config.js` is the only module that reads the environment; no default for `JWT_SECRET` or `DATABASE_URL` | `auth.test.js`: `S2 the server refuses to start without JWT_SECRET` |
| S3 | No `cors()`: the browser reaches the API through the Vite proxy, same origin | `auth.test.js`: `S3 an unknown origin gets no CORS header` |
| S4 | TODO (Sơn) | TODO |
| S5 | TODO (Sơn) | TODO |

### R5 — the draft schedule follows the brief

On the seed, A12 and A13 are still Pending Review and A08 chose 11:00–12:00, after the Event Operations interviewer's availability.

```http
POST /api/campaigns/sab-2026/schedule/generate
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"date": "2026-11-07", "start": "09:00", "end": "12:00", "slotMinutes": 20}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"schedule": {"campaignId": "sab-2026", "status": "draft", "params": {…}, "rows": [{"applicationId": "A03", "status": "proposed", …}, …], "confirmedAt": null}}
```

A01–A07 are `proposed`; A08 is `unassigned` with the reason "No Event Operations interviewer is free in the windows Hoàng Thảo Vy chose (11:00–12:00)."; neither A12 nor A13 (Pending Review) has a row.

### R6 — every edit is checked again

After the R5 request, move A02 to 09:20, the time of A01 (same applicant):

```http
PATCH /api/campaigns/sab-2026/schedule
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"rows": [{"applicationId": "A02", "start": "2026-11-07T09:20:00+07:00", "interviewerId": "u-int-comms", "roomId": "r-b"}]}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"schedule": {"campaignId": "sab-2026", "status": "draft", "params": {…}, "rows": […], "confirmedAt": null}}
```

A01 and A02 are both `conflict`, each reason naming the other.

### R7 — confirmation has conditions, then nothing changes

On a fresh seed, right after the R5 request (not after R6), while applications are still open:

```http
POST /api/campaigns/sab-2026/schedule/confirm
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CONFLICT", "message": "Cannot confirm: the campaign still accepts applications; A12 (Mai Phương Thảo) is still Pending Review; A13 (Lý Gia Hân) is still Pending Review; A08 (Hoàng Thảo Vy) is Unassigned."}}
```

The full path to a confirmed schedule, and the 409 on every later change, is `docs/api/05-schedule.md` run alone.

### R8 (results) — Pass or Fail per application, then one notification each

`docs/api/07-results.md` run alone: its first six requests build a confirmed schedule through the API, then it records Pass for A01 and Fail for A02 separately, refuses Publish while a row has no decision, publishes, and shows studentA exactly two notifications (N-A01, N-A02). Published results answer 409 to any change.

### S2 — no secret in the code

```sh
git log --all -p | grep -nE "JWT_SECRET *= *[^E]|postgres://[^ ]*:[^E@ ]+@"   # no real secret in any commit
git log --all --name-only --format= | grep -E "(^|/)\.env$"                    # no .env ever committed
cd server && node src/server.js                                                  # with JWT_SECRET removed from server/.env: exits 1, "Missing environment variable(s): JWT_SECRET"
```

The first command finds no real secret. Its only hits are: AI-log and checklist text that quotes the pattern; the pre-commit hook test strings (`postgres://u:secret@h/db`); and the CI workflow's throwaway service database (`ci-only`, marked EXAMPLE, reachable only inside the CI job).

`src/config.js` also reads `server/.env`, so unsetting the variable in the shell is not enough: remove its line from `server/.env` for this command, then put it back.

### S3 — no CORS for unknown origins

```sh
curl -i -H "Origin: http://attacker.example" http://localhost:3001/api/auth/me
```

The answer is `401` with no `Access-Control-Allow-Origin` header.

## 6. Uploads

TODO (Sơn): accepted type and size, where files go (`UPLOAD_DIR`), who may open them.

## 7. Sign-in

The front end keeps the token and the user in `localStorage` (`clubflow.auth`, `client/src/lib/session.js`), read through `useAuth()`. Why: a reload or a new tab stays signed in without a sign-up or refresh flow, which is out of scope. The token lives 8 hours. Signing out removes it. A `401` on a request that carried the token in use removes it too and opens sign-in with the server's reason; a late `401` for an older token is ignored.

## 8. Product owner decisions

The front end's table (`FRONTEND.md` → *Product owner decisions*) applies to the server unchanged:

| Topic | Decision | Source |
|---|---|---|
| Editing after Published; closing early | The Executive may still edit a published campaign while it accepts applications: add positions, change quotas, extend or **close applications early**. Positions that have applications stay. The interview date and the time windows offered to applicants lock when the first valid application arrives. After the schedule is Confirmed, the campaign, applications and schedule are read-only. | [Q-03](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572271735804960/?comment_id=28728568636841935&reply_comment_id=28731471893218276) |
| Time zone and closing time | Vietnam time (UTC+7). Applications are accepted before the closing moment and refused from that moment on; a closing date alone means 00:00 of the next day. | [Q-02](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572271735804960/?comment_id=28728568636841935&reply_comment_id=28731471893218276) |
| First-fit scheduling | Only Shortlisted applications, in submission order (application id breaks ties); earliest slot first; interviewers and rooms in a fixed order; no valid combination → Unassigned with its reason. No global optimisation. | [Q-01](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572271735804960/?comment_id=28728568636841935&reply_comment_id=28731471893218276) |
| Application form | Required: full name, student ID, faculty, e-mail, phone, prefilled from the account; e-mail and phone editable, the other three read-only. | [Q1](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572271735804960/?comment_id=28742432092122256&reply_comment_id=28745446111820854) |
| Applicant availability | The Executive sets the interview date and the time windows; each applicant picks **at least three distinct windows** from that list. The interview slot is assigned later by scheduling. | [Q2](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572271735804960/?comment_id=28742432092122256&reply_comment_id=28745446111820854) |
| Assessment | One per completed interview by the assigned interviewer; a written assessment is enough; 1–5 scores (fit, communication, motivation) and a Pass/Fail recommendation are optional. Editing a sent assessment is optional (only before results are published). | [Q3](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572271735804960/?comment_id=28742432092122256&reply_comment_id=28745446111820854), [Q-04/Q-06](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572271735804960/?comment_id=28728568636841935&reply_comment_id=28731471893218276) |
| Final decision | The Executive may record Pass/Fail without an assessment; the screen shows that the assessment is missing or the applicant was absent. | [Q4, Q7](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572271735804960/?comment_id=28742432092122256&reply_comment_id=28745446111820854) |
| Publishing results | All at once for the campaign, when every Shortlisted application has Pass/Fail and every interview case is handled; not in batches. A missing assessment alone does not block it. | [Q5, Q7](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572271735804960/?comment_id=28742432092122256&reply_comment_id=28745446111820854) |
| Applicant after CV rejection | Sees "Rejected at CV screening" on that application, with the reason if the Executive gave one; internal notes stay private. | [Q6](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572271735804960/?comment_id=28742432092122256&reply_comment_id=28745446111820854) |
| When the applicant sees the CV screening status | **Team reading (2026-11-18), no explicit answer:** the applicant sees Pending Review, Shortlisted or Rejected as soon as the Executive saves the decision; only the final Pass/Fail waits for Publish Results. The business description separates the applicant's *status* from *published results* and has no separate step for publishing CV screening results; the Q6 reply's "once CV screening results are published" is read as that saved decision. | Business description v1.1, section 2 and section 6.3; [Q6](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572271735804960/?comment_id=28742432092122256&reply_comment_id=28745446111820854) |
| Notifications | In-app only; e-mail is out of scope. | [Q-05](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572271735804960/?comment_id=28728568636841935&reply_comment_id=28731471893218276) |
| Withdraw or edit an application | Optional; if built, only while the campaign accepts applications and before the application is reviewed. A confirmed schedule is read-only. | [Q-06](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572271735804960/?comment_id=28728568636841935&reply_comment_id=28731471893218276) |
| CV access | PDF, at most 5 MB. Applicants see only their own CV, interviewers only the CVs of assigned applications, the Executive the CVs of the campaign, also when the file URL is opened directly. | [Q-07](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572271735804960/?comment_id=28728568636841935&reply_comment_id=28731471893218276) |

Server-only reading: assessments are accepted once the schedule is confirmed, by the assigned interviewer, once (rubric R8). The server does not also wait for the interview's end time: one `APP_TODAY` serves the whole C1–C11 walk, and a value late enough for C10 would close applications for C5 (#104).

## 9. Not done

- TODO: rows above marked TODO.
