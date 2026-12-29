# ClubFlow API contract

This folder is the contract between the React app in `client/` and the API. The mock (`mock/server.mjs`) answers exactly as written here, and in PA#4 the Express server takes its place without the front end changing. Front-end code calls only the endpoints in the table below.

## Base path

Every endpoint starts with `/api`. The front end calls relative paths (`/api/campaigns`); Vite forwards `/api` to `http://localhost:3001`.

## Who is calling

Sign in with `POST /api/auth/login` (`01-auth.md`). The answer carries a `token`. Every other request that needs a signed-in user sends it:

```text
Authorization: Bearer <token>
```

The role (`executive`, `applicant`, `interviewer`) comes from the token, never from the URL or the body. Requests without a valid token get `401`; a valid token with the wrong role gets `403`.

## Error shape

Every error answer, for every endpoint, has this body:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Some fields are not valid.",
    "fields": {
      "email": "Enter your e-mail."
    }
  }
}
```

- `code`: one of the codes in the table below.
- `message`: one sentence a person can read.
- `fields`: only on `400 VALIDATION_ERROR`, one message per invalid field. A field inside a list is named with its index, for example `positions[1].quota`.

## Status codes

| Status | `code` | When |
|---|---|---|
| `200 OK` | — | Read or change succeeded |
| `201 Created` | — | Something was created |
| `400 Bad Request` | `VALIDATION_ERROR` | A field is missing, has the wrong type or breaks a limit; `fields` says which |
| `401 Unauthorized` | `UNAUTHENTICATED` | No token, an unknown token, or a wrong e-mail/password at sign-in |
| `403 Forbidden` | `FORBIDDEN` | Signed in, but this role (or this user) may not do it |
| `404 Not Found` | `NOT_FOUND` | No such resource, or an unknown path under `/api` |
| `409 Conflict` | `CONFLICT` | The request clashes with the current state (for example a duplicate application, or a change to a confirmed schedule) |
| `500 Internal Server Error` | `SERVER_ERROR` | The server failed (the mock's `error` mode answers this to every request except sign-in) |

## Endpoints

| Method | Path | Roles | File |
|---|---|---|---|
| `POST` | `/api/auth/login` | anyone | `01-auth.md` |
| `POST` | `/api/auth/sign-up` | anyone | `01-auth.md` |
| `GET` | `/api/auth/me` | executive, applicant, interviewer | `01-auth.md` |
| `GET` | `/api/auth/google` | anyone | `01-auth.md` |
| `POST` | `/api/auth/google` | anyone | `01-auth.md` |
| `POST` | `/api/auth/register` | anyone with a Google credential of the school | `01-auth.md` |
| `GET` | `/api/campaigns` | anyone | `02-campaigns.md` |
| `GET` | `/api/campaigns/:campaignId` | anyone | `02-campaigns.md` |
| `GET` | `/api/executive/campaigns` | executive | `02-campaigns.md` |
| `POST` | `/api/executive/campaigns` | executive | `02-campaigns.md` |
| `GET` | `/api/executive/campaigns/:campaignId` | executive | `02-campaigns.md` |
| `PUT` | `/api/executive/campaigns/:campaignId/draft` | executive | `02-campaigns.md` |
| `POST` | `/api/executive/campaigns/:campaignId/preview` | executive | `02-campaigns.md` |
| `POST` | `/api/executive/campaigns/:campaignId/publish` | executive | `02-campaigns.md` |
| `POST` | `/api/executive/campaigns/:campaignId/close-applications` | executive | `02-campaigns.md` |
| `GET` | `/api/executive/campaigns/:campaignId/interview-setup` | executive | `03-interview-setup.md` |
| `GET` | `/api/executive/campaigns/:campaignId/interviewers` | executive | `03-interview-setup.md` |
| `GET` | `/api/executive/campaigns/:campaignId/rooms` | executive | `03-interview-setup.md` |
| `PUT` | `/api/executive/campaigns/:campaignId/interview-setup` | executive | `03-interview-setup.md` |
| `POST` | `/api/applications` | applicant | `04-applications.md` |
| `GET` | `/api/applications` | applicant owner, managed executive | `04-applications.md` |
| `GET` | `/api/applications/statistics` | managed executive | `04-applications.md` |
| `GET` | `/api/applications/export.csv` | managed executive | `04-applications.md` |
| `GET` | `/api/applications/:id` | applicant owner, managed executive | `04-applications.md` |
| `GET` | `/api/applications/:id/cv` | applicant owner, managed executive, assigned Confirmed interviewer | `04-applications.md` |
| `PATCH` | `/api/applications/:id/note` | managed executive | `04-applications.md` |
| `PATCH` | `/api/applications/:id/screening` | managed executive | `04-applications.md` |
| `GET` | `/api/campaigns/:campaignId/schedule` | executive | `05-schedule.md` |
| `POST` | `/api/campaigns/:campaignId/schedule/generate` | executive | `05-schedule.md` |
| `PATCH` | `/api/campaigns/:campaignId/schedule` | executive | `05-schedule.md` |
| `POST` | `/api/campaigns/:campaignId/schedule/confirm` | executive | `05-schedule.md` |
| `GET` | `/api/interviews` | interviewer (own Confirmed assignments) | `06-assessments.md` |
| `GET` | `/api/interviews/:id` | assigned Confirmed interviewer | `06-assessments.md` |
| `GET` | `/api/interviews/:id/assessment` | assigned Confirmed interviewer, managed executive (Confirmed) | `06-assessments.md` |
| `POST` | `/api/interviews/:id/assessment` | assigned Confirmed interviewer | `06-assessments.md` |
| `GET` | `/api/campaigns/:campaignId/results` | executive | `07-results.md` |
| `PATCH` | `/api/campaigns/:campaignId/results` | executive | `07-results.md` |
| `POST` | `/api/campaigns/:campaignId/results/publish` | executive | `07-results.md` |
| `GET` | `/api/notifications` | applicant | `07-results.md` |

Each resource gets its own numbered file (`02-…`, `03-…`), in the order its examples must run on a freshly started mock. Every endpoint added to a file is added to this table in the same commit.

## Time on the mock

Every time is Vietnam time (UTC+7). The mock does not read the computer's clock; its "now" follows the state of the campaign, so that one run of the examples can go through the whole flow:

| State | "Now" on the mock | What it allows |
|---|---|---|
| From start until the schedule is confirmed | `2026-10-20T10:00:00+07:00` (`mock/data/clock.json`) | Applications are accepted until the Executive closes them (`02-campaigns.md`) |
| After `POST /api/campaigns/:campaignId/schedule/confirm` succeeds | `2026-11-07T12:00:00+07:00` | Every interview on 7 November has ended, so interviewers can send their assessments (`06-assessments.md`) |

A rule that depends on time ("before the closing moment", "after the interview has ended") compares with this "now". Restarting the mock goes back to the first row.

## How examples are written

Each endpoint has at least one example: a request block followed by its answer block, both fenced as `http`. `tools/contract-check.mjs` sends them to a freshly started mock: this file first, then the other files in alphabetical order, each from top to bottom.

- `Authorization: Bearer {{token:<name>}}` uses a name from the *Demo accounts* table of `FRONTEND.md` (`exec`, `studentA`, `int-content`, `int-comms`).
- `…` in an answer stands for anything: a value (`"token": "…"`), an object (`{…}`), a list (`[…]`), or more items or fields at the end (`, …`). Never in a request body.
- An upload may be a `sh` block with one `curl` command instead of a request block.

## Changes

Each file ends with a `## Changes` section. Once front-end code calls an endpoint, every later change to it gets a line there: the date, what changed, and why.

- 2026-11-18: first version (base path, auth header, error shape, status codes, auth endpoints).
- 2026-11-21: *Time on the mock* (the mock's "now" follows the schedule state; review of PR #26); schedule endpoints of `05-schedule.md`.
- 2026-11-22: results and notification endpoints of `07-results.md`.
- 2026-11-23: register the interview setup and catalogue endpoints from `03-interview-setup.md`.
- 2026-11-24: register the campaign endpoints in `02-campaigns.md` (#64) and the application endpoints in `04-applications.md` (#66).
- 2026-11-25: register the interview and assessment endpoints in `06-assessments.md` (#68).
- 2026-11-25: restore one continuous endpoint table for the submission guide.
- 2026-12-29: register the Google sign-in and sign-up endpoints in `01-auth.md`.
