# Results and notifications

The Executive records Pass or Fail for each Shortlisted application, then publishes the results of the campaign once; each applicant then sees the result on that application and gets an in-app notification (step C11). Rules come from the product owners' answers on the final decision, publishing results and notifications (`FRONTEND.md` → *Product owner decisions*, Q4, Q5, Q7, Q-05).

Who may call: the results endpoints are for the `executive` only; `GET /api/notifications` is for the `applicant`. The applicant reads the result itself on the application (`result` in `04-applications.md`), not here.

## The results object

| Field | Type | Notes |
|---|---|---|
| `campaignId` | string | `sab-2026` |
| `status` | string | `unpublished` or `published` |
| `publishedAt` | string \| null | ISO time of publishing; `null` until published |
| `rows` | array | One row per interview of the confirmed schedule (`05-schedule.md`); `[]` until the schedule is confirmed |

Rows are in the order of the schedule: by `start`, then by `applicationId`.

## A row

| Field | Type | Notes |
|---|---|---|
| `applicationId` | string | `A01` |
| `interviewId` | string | `I-A01`, as in `05-schedule.md` |
| `applicantName` | string | Applicant's full name |
| `positionId`, `positionTitle` | string | The position of this application |
| `start` | string | ISO start of the interview, `+07:00` |
| `hasAssessment` | boolean | The assigned interviewer has sent an assessment (`06-assessments.md`). `false` is shown as "Assessment missing"; it does not block a decision or publishing (Q4, Q5, Q7) |
| `decision` | string \| null | `pass`, `fail`, or `null` while the Executive has not decided |

The counts on the screen (Pass, Fail, not decided, assessment missing) are counted from `rows`.

## Rules

- **One decision per application.** A decision on A01 never changes A02, even for the same applicant.
- **When.** Decisions can be saved once the schedule is confirmed and until the results are published.
- **Publish once (Q5).** Publishing needs a decision on every row and happens once for the whole campaign. After that the results are read-only, each application's `result` (`04-applications.md`) shows its decision, and each applicant gets one notification per application.

## GET /api/campaigns/:campaignId/results

Success: `200` with `results`.

Errors: `401 UNAUTHENTICATED`; `403 FORBIDDEN` (not the Executive); `404 NOT_FOUND` (no such campaign).

## PATCH /api/campaigns/:campaignId/results

Saves the decisions of the rows sent; rows not sent stay as they are. The screen may send one row per click.

Body:

| Field | Type | Required | Limits |
|---|---|---|---|
| `rows` | array | yes | 1 or more items |
| `rows[i].applicationId` | string | yes | A row of the results (a Shortlisted application with a confirmed interview) |
| `rows[i].decision` | string | yes | `pass` or `fail` |

Success: `200` with `results`.

Errors:

- `400 VALIDATION_ERROR`: `fields` names each problem by index, for example `rows[0].decision`: "Choose pass or fail.", `rows[0].applicationId`: "A09 has no interview to decide on."
- `401`, `403`, `404` as above.
- `409 CONFLICT`: the schedule is not confirmed yet, or the results are already published.

## POST /api/campaigns/:campaignId/results/publish

**Publish Results.** No body.

Success: `200` with `results` (`status: "published"`, `publishedAt` set).

Errors:

- `401`, `403`, `404` as above.
- `409 CONFLICT`: the schedule is not confirmed; the results are already published; or a row has no decision. The `message` names each of those rows, for example "Cannot publish: no decision for A03 (Lê Thu Hà), A04 (Trần Gia Huy)."

## GET /api/notifications

The signed-in applicant's notifications, newest first.

A notification:

| Field | Type | Notes |
|---|---|---|
| `id` | string | `N-A01` |
| `applicationId` | string | The application it is about |
| `message` | string | One sentence, for example "Your result for Content Team Specialist (A01): Pass." |
| `createdAt` | string | ISO time, `+07:00` |

Success: `200` with `notifications` (`[]` before results are published).

Errors: `401 UNAUTHENTICATED`; `403 FORBIDDEN` (not an applicant).

## Examples

They run in this order on a fresh mock, after the examples of `01`–`06`. They expect what those files leave behind: the schedule confirmed with nine interviews (A01–A08 and A12) and the mock's time after the interview day.

Example — the results before any decision:

```http
GET /api/campaigns/sab-2026/results
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"results": {"campaignId": "sab-2026", "status": "unpublished", "publishedAt": null, "rows": [{"applicationId": "A03", "interviewId": "I-A03", "applicantName": "Lê Thu Hà", "positionId": "p-content", "positionTitle": "Content Team Specialist", "start": "2026-11-07T09:00:00+07:00", "hasAssessment": false, "decision": null}, …]}}
```

Example — an applicant may not read the results:

```http
GET /api/campaigns/sab-2026/results
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "…"}}
```

Example — publishing before every row has a decision:

```http
POST /api/campaigns/sab-2026/results/publish
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CONFLICT", "message": "…"}}
```

Example — a wrong decision and an application without an interview:

```http
PATCH /api/campaigns/sab-2026/results
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"rows": [{"applicationId": "A01", "decision": "maybe"}, {"applicationId": "A09", "decision": "pass"}]}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "…", "fields": {"rows[0].decision": "…", "rows[1].applicationId": "…"}}}
```

Example — Pass for A01 and Fail for A02, two applications of Student A decided separately:

```http
PATCH /api/campaigns/sab-2026/results
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"rows": [{"applicationId": "A01", "decision": "pass"}, {"applicationId": "A02", "decision": "fail"}]}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"results": {"campaignId": "sab-2026", "status": "unpublished", "publishedAt": null, "rows": [{"applicationId": "A03", "interviewId": "I-A03", "applicantName": "Lê Thu Hà", "positionId": "p-content", "positionTitle": "Content Team Specialist", "start": "2026-11-07T09:00:00+07:00", "hasAssessment": false, "decision": null}, …]}}
```

Example — no notification before publishing:

```http
GET /api/notifications
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"notifications": []}
```

Example — decisions for the other seven rows:

```http
PATCH /api/campaigns/sab-2026/results
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"rows": [{"applicationId": "A03", "decision": "pass"}, {"applicationId": "A04", "decision": "pass"}, {"applicationId": "A05", "decision": "fail"}, {"applicationId": "A06", "decision": "pass"}, {"applicationId": "A07", "decision": "fail"}, {"applicationId": "A08", "decision": "pass"}, {"applicationId": "A12", "decision": "pass"}]}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"results": {"campaignId": "sab-2026", "status": "unpublished", "publishedAt": null, "rows": [{"applicationId": "A03", "interviewId": "I-A03", "applicantName": "Lê Thu Hà", "positionId": "p-content", "positionTitle": "Content Team Specialist", "start": "2026-11-07T09:00:00+07:00", "hasAssessment": false, "decision": "pass"}, …]}}
```

Example — Publish Results:

```http
POST /api/campaigns/sab-2026/results/publish
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"results": {"campaignId": "sab-2026", "status": "published", "publishedAt": "2026-11-07T12:00:00+07:00", "rows": […]}}
```

Example — Student A's notifications, one per application:

```http
GET /api/notifications
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"notifications": [{"id": "N-A01", "applicationId": "A01", "message": "Your result for Content Team Specialist (A01): Pass.", "createdAt": "2026-11-07T12:00:00+07:00"}, {"id": "N-A02", "applicationId": "A02", "message": "Your result for Communications Officer (A02): Fail.", "createdAt": "2026-11-07T12:00:00+07:00"}]}
```

Example — the Executive has no notifications endpoint:

```http
GET /api/notifications
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "…"}}
```

Example — published results cannot be changed:

```http
PATCH /api/campaigns/sab-2026/results
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"rows": [{"applicationId": "A02", "decision": "pass"}]}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CONFLICT", "message": "…"}}
```

Example — nor published again:

```http
POST /api/campaigns/sab-2026/results/publish
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CONFLICT", "message": "…"}}
```

## Changes

- 2026-11-22: first version.
