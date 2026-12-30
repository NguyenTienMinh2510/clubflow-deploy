# ClubFlow — Back end

The Express server behind ClubFlow: `server/`, PostgreSQL 17, JWT sign-in. It serves the contract in `docs/api/`.

## 1. How to run it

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
| `AWS_ENDPOINT_URL_S3` | Optional S3-compatible bucket endpoint for CVs, with `AWS_REGION`, `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY`. On Vercel name the last three `S3_…`, because it reserves the `AWS_…` names |
| `JWT_SECRET` | Signs and checks tokens. No default: without it the server exits with a message (S2) |
| `APP_TODAY` | The demo's "now" (`2026-10-20T10:00:00+07:00`). Every rule that compares a date with today reads it, never the machine clock. One value for every contract file and the whole C1–C11 walk: applications are open at this moment |

The front end: `cd client && npm ci && npm run build && npx vite preview`; `/api` is forwarded to `http://localhost:3001`.

## 2. Demo accounts

| Name in examples | Role | E-mail | Password |
|---|---|---|---|
| exec | Executive | exec@clubflow.test | exec-demo |
| studentA | Applicant (A01 Content, A02 Communications) | studenta@clubflow.test | studenta-demo |
| studentB | Applicant (A13 Event Operations) | studentb@clubflow.test | studentb-demo |
| int-content | Interviewer for Content | int-content@clubflow.test | int-content-demo |
| int-comms | Interviewer for Communications | int-comms@clubflow.test | int-comms-demo |
| int-events | Interviewer for Event Operations | int-events@clubflow.test | int-events-demo |

No person is both an applicant and an interviewer. The seed's internal screening note on A01 reads: "Check portfolio examples at interview."

## 3. Data model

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

## 4. Rules and checks

Test files are in `server/test/`; `npm test` runs them all.

| Rule | Where the server enforces it | Test that proves it |
|---|---|---|
| R1: a campaign publishes only when it is complete | `src/campaign-validation.js` (`validateCampaign`), `src/routes/campaigns.js` (publish), `src/data/campaigns.js` (`writeCampaign`) | `r1-campaign-publish.test.js`: `R1 publish with a missing title returns 400 and the campaign stays draft`, `R1 closing date before opening date returns 400`, `R1 position with no quota returns 400` (each refusal leaves the working draft and the public version unchanged, then a valid Publish returns 200) |
| R2: an application is checked before it is stored | `src/data/applications.js` (`createApplication`), `src/routes/applications.js` (Multer limits) | `r2-application-validation.test.js`: `R2 a CV that is not a PDF is refused and nothing is stored`, `R2 a CV one byte over 5 MB is refused and nothing is stored`, `R2 a statement of 301 words is refused and nothing is stored`, `R2 availability outside the campaign slots is refused and nothing is stored`, `R2 applying to a closed campaign is refused and nothing is stored` |
| R3: one application per position | `src/data/applications.js` (`createApplication`); `UNIQUE (applicant_id, position_id)` in `db/schema.sql` | `r3-r4-application-independence.test.js`: `R3 second application for the same position returns 409 without records or orphan files`, `R3 another eligible position in the same campaign is allowed` |
| R4: a decision changes one application | `src/data/applications.js` (`changeApplication`, updates one application by id) | `r3-r4-application-independence.test.js`: `R4 shortlisting A01 leaves A02 unchanged`, `R4 the internal note stays on A01 and does not modify A02` |
| R5: the draft schedule follows the business rules | `src/schedule.js` (`generateRows`, `slotProblems`), `src/routes/schedule.js` (generate) | `schedule.test.js`: `R5 only shortlisted applications are scheduled`, `R5 an interviewer from another position is never assigned`, `R5 one room never holds two interviews at once`, `R5 a student never has two overlapping interviews`, `R5 an application that cannot be placed is Unassigned with a reason` |
| R6: every edit is checked again | `src/schedule.js` (`markConflicts`), `src/routes/schedule.js` (PATCH) | `schedule.test.js`: `R6 moving A01 and A02 to 09:00–09:20 makes both Conflict naming each other`, `R6 one interviewer twice at once is a Conflict`, `R6 one room twice at once is a Conflict`, `Save Changes refuses the same application twice and changes nothing (X2 finding 1)` |
| R7: confirmation has conditions, then nothing changes | `src/schedule.js` (`confirmProblems`), `src/routes/schedule.js` (confirm), `src/data/schedule.js` (`assertNotConfirmed`, called by every write to a campaign, setup, application or schedule) | `confirm.test.js`: `R7 confirm is refused with 409 naming the applications …` (three tests), `R7 Approve & Confirm Schedule makes the schedule read-only`, `R7 assertNotConfirmed lets a write through before Confirm and refuses it with 409 after` |
| R8 (assessment): only the assigned interviewer, once, after Confirm | `src/data/assessments.js` (`authorize`, `validate`, `createAssessment`), `src/routes/assessments.js` | `r8-assessments.test.js`: `R8 only the assigned interviewer submits an assessment with the shared clock and exact projection`, `R8 no assessment before the schedule is confirmed, then submission succeeds before interview end`, `R8 an assessment is accepted once and a duplicate cannot overwrite its values or timestamp` |
| R8 (results): Pass or Fail per application, then one notification each | `src/routes/results.js` | `results.test.js`: `R8 the executive records Pass or Fail per application`, `R8 the applicant sees only their own result and notification after publish`, `R8 two Publish Results at the same time publish once` |
| S1: user input never becomes SQL | Every query takes values as `$1, $2 …` (`src/db.js`); sort and filter field names come from allow-lists. Campaign and setup SQL (`src/data/campaigns.js`, `src/data/interviewSetup.js`) is fixed text with positional parameters; contracts 02/03 have no search, filter or sort parameter. Applications: `src/data/applications.js` takes `sortBy`/`sortOrder` from allow-lists and matches the search text literally | `auth.test.js`: `S1 sign-in with ' OR '1'='1 fails`; `s1-campaign-setup.test.js`: `S1 injected campaign identifiers stay literal data and cannot select another campaign`, `S1 campaign text with SQL syntax is stored as text without changing the public record`; `foundation.test.js`: `a NUL character in a value answers 400, not 500 (X2 finding 2)`; `s1-applications.test.js`: `S1 an unknown or injection-like sort is refused with 400 before any state change`, `S1 repeated sort and forged applicant selectors cannot bypass the query allow-list` |
| S2: no secret in the code | `src/config.js` is the only module that reads the environment; no default for `JWT_SECRET` or `DATABASE_URL` | `auth.test.js`: `S2 the server refuses to start without JWT_SECRET` |
| S3: no CORS for unknown origins | No `cors()`: the browser reaches the API through the Vite proxy, same origin | `auth.test.js`: `S3 an unknown origin gets no CORS header` |
| S4: ownership | Role and ownership checks in `src/routes/applications.js`, `src/data/applications.js`, `src/data/assessments.js` (`authorize`) | `s4-applications-assessments.test.js`: the five `S4` tests (other applicant, unassigned interviewer, applicant writes, CV without token, private note in every relevant GET) |
| S5: upload limits | `src/routes/applications.js`, `src/data/applications.js` (`createApplication`, `applicationCv`) | `s5-applications-upload.test.js`: the six `S5` tests: `S5 a PDF of 5 MB plus one byte is refused without row, join or file changes`, `S5 an HTML file named cv.pdf is refused despite its PDF MIME type`, `S5 a traversal filename containing a real PDF uses a UUID name and authorized PDF retrieval`, `S5 a real PDF named ../../index.js is stored under a server name`, `S5 a real PDF declared as application/octet-stream is stored under a UUID name`, `S5 CV retrieval refuses a stored traversal path without reading a file` |

## 5. Uploads

One upload: the CV of an application. Accepted: a non-empty file starting with `%PDF-`, at most 5 MB (5,242,880 bytes). The file name and the declared type are not checked (contract 04 → *Changes*). `%PDF-` is a check of the first five bytes, not a check of the PDF structure: a damaged file that starts with `%PDF-` is stored. It is read into memory, then stored by `src/storage.js` under a UUID name the server makes up: in the private bucket `scanner` when `AWS_ENDPOINT_URL_S3` is set, otherwise in the `cv_files` table; the uploaded name is kept only for display. The upload is the last step of the application's transaction, so a failed upload saves no application; if only the final commit fails, an unused file can stay in the bucket. No file on disk (hosts such as Render clear it).

Only `GET /api/applications/:id/cv` serves it, as `application/pdf` with `Cache-Control: private, no-store`, to the owning applicant, the Executive, or the qualified interviewer assigned to that application in a Confirmed schedule. A stored name with no row in `cv_files` is a 404.

## 6. Sign-in

The front end keeps the token and the user in `localStorage` (`clubflow.auth`, `client/src/lib/session.js`), read through `useAuth()`. Why: a reload or a new tab stays signed in without a sign-up or refresh flow, which is out of scope. The token lives 8 hours. Signing out removes it. A `401` on a request that carried the token in use removes it too and opens sign-in with the server's reason; a late `401` for an older token is ignored.

## 7. Business rules

See [FRONTEND.md](FRONTEND.md#4-business-rules). Assessments are accepted once the schedule is confirmed, by the assigned interviewer, once; the server does not wait for the end of the interview.
