# Interview schedule

The Executive generates a draft interview schedule, fixes it, and confirms it (steps C8 and C9). The campaign has one schedule. Rules come from the business description v1.1 (BR-10, BR-11) and the product owners' answer on first-fit scheduling (`FRONTEND.md` → *Product owner decisions*, Q-01).

Who may call: every endpoint in this file is for the `executive` only. Applicants see their own interview time on their application (`04-applications.md`); interviewers see their own interviews (`06-assessments.md`).

## The schedule object

| Field | Type | Notes |
|---|---|---|
| `campaignId` | string | `sab-2026` |
| `status` | string | `none` (never generated), `draft` or `confirmed` |
| `params` | object \| null | The values of the last generation: `date`, `start`, `end`, `slotMinutes`; `null` while `status` is `none` |
| `rows` | array | One row per Shortlisted application in the draft; `[]` while `status` is `none` |
| `confirmedAt` | string \| null | ISO time of confirmation; `null` until confirmed |

Rows are ordered by `start`, then by `applicationId`; Unassigned rows come last.

## A row

| Field | Type | Notes |
|---|---|---|
| `interviewId` | string | `I-` + application id (`I-A01`). One interview per application (BR-10); `06-assessments.md` uses this id |
| `applicationId` | string | `A01` |
| `applicantName` | string | Applicant's full name |
| `positionId`, `positionTitle` | string | The position of this application |
| `status` | string | `proposed`, `conflict` or `unassigned` |
| `start`, `end` | string \| null | ISO times with `+07:00`; `null` when `unassigned` |
| `interviewerId`, `interviewerName` | string \| null | `null` when `unassigned` |
| `roomId`, `roomName` | string \| null | `null` when `unassigned` |
| `reason` | string \| null | `unassigned`: why no slot fits. `conflict`: which interview overlaps and what they share. `null` when `proposed` |

The counts on the screen (Proposed, Conflict, Unassigned) are counted from `rows`; the API sends no separate counts.

## Rules

- **Slot fits (BR-10).** A slot starts at the start of one of the campaign's interview windows and lasts `slotMinutes` (from `03-interview-setup.md`); it must end inside that window. The window must be one the applicant chose, the slot must be inside the availability of the interviewer, and the interviewer must be assigned to the application's position. A slot is never shortened: when `slotMinutes` is longer than the window, the window has no slot, and an application left without one is `unassigned` with that reason.
- **Conflict (BR-11).** Two interviews overlap in time and share the applicant (the same person, even for two positions), the interviewer or the room. Back-to-back interviews (09:00–09:20 and 09:20–09:40) do not overlap. Both overlapping rows get `status: "conflict"`, each naming the other.
- **First-fit generation (Q-01).** Shortlisted applications in submission order (application id breaks ties). For each one: the earliest slot that fits, with interviewers and rooms tried in a fixed order (interviewer id, then room id), skipping anything already taken at that time. No slot → `unassigned` with its reason. Generation never creates a conflict; conflicts come from changes saved by the Executive.
- **Locks.** The Executive can generate a draft while applications are open (Business Description §4, step 4), and applications must be closed to confirm it (BR-13). After confirmation the schedule is read-only: generating and saving changes answer `409`.
- **Confirm (BR-13).** Confirming needs: applications closed, no application of the campaign still Pending Review (`submitted`), exactly one row for every Shortlisted application (one shortlisted after the draft was generated has no row: generate again), and no row `unassigned` or `conflict`. With no Shortlisted application there is nothing to schedule: generating answers `409` and the interview step is skipped (BR-13).

## GET /api/campaigns/:campaignId/schedule

Success: `200` with `schedule`.

Errors: `401 UNAUTHENTICATED`; `403 FORBIDDEN` (not the Executive); `404 NOT_FOUND` (no such campaign).

## POST /api/campaigns/:campaignId/schedule/generate

Generates a new draft and replaces any earlier draft.

Body:

| Field | Type | Required | Limits |
|---|---|---|---|
| `date` | string `YYYY-MM-DD` | yes | The campaign's interview date (`2026-11-07`) |
| `start` | string `HH:MM` | yes | Earliest interview start, Vietnam time |
| `end` | string `HH:MM` | yes | Latest interview end; after `start` |
| `slotMinutes` | integer | yes | 15, 20 or 30, and equal to the interview setup's slot length |

Only interview windows between `start` and `end` on `date` are used.

Success: `201` with `schedule` (`status: "draft"`).

Errors:

- `400 VALIDATION_ERROR`: a field missing or out of its limits; `fields` names each one.
- `401`, `403`, `404` as above.
- `409 CONFLICT` if the schedule is confirmed or no application is Shortlisted ("No application is Shortlisted, so there are no interviews to schedule.").

## PATCH /api/campaigns/:campaignId/schedule

**Save Changes.** Sends the rows the Executive changed with Edit, Resolve or + Assign Slot; rows not sent stay as they are. The server checks every sent row, recomputes the status and reason of **every** row, and returns the whole schedule.

Body:

| Field | Type | Required | Limits |
|---|---|---|---|
| `rows` | array | yes | 1 or more items, one per application |
| `rows[i].applicationId` | string | yes | A row of the current draft |
| `rows[i].start` | string | yes | ISO start of a slot that fits the row (see *Slot fits*) |
| `rows[i].interviewerId` | string | yes | An interviewer assigned to the row's position and free for that slot |
| `rows[i].roomId` | string | yes | A room of the interview setup |

A row that breaks *Slot fits* is refused (`400`); a row that only overlaps another row is saved as `conflict`.

Success: `200` with `schedule`.

Errors:

- `400 VALIDATION_ERROR`: `fields` names each problem by index, for example `rows[0].start`: "Nguyễn Hoài An did not choose 11:00–11:20.", `rows[0].interviewerId`: "Phạm Minh Đức is not available 11:00–11:20."
- `401`, `403`, `404` as above.
- `409 CONFLICT`: no draft yet (`status: "none"`), or the schedule is confirmed.

## POST /api/campaigns/:campaignId/schedule/confirm

**Approve & Confirm Schedule.** No body.

Success: `200` with `schedule` (`status: "confirmed"`, `confirmedAt` set). From then on the schedule, the applications and the campaign are read-only, applicants see their interview on their application, and interviewers see their interviews. The mock's time also moves past the interview day (`README.md` → *Time on the mock*).

Errors:

- `401`, `403`, `404` as above.
- `409 CONFLICT`: no draft yet; the schedule is already confirmed; or a condition of *Confirm (BR-13)* is not met. The `message` names each problem, for example "Cannot confirm: A08 (Hoàng Thảo Vy) is Unassigned; A01 and A02 (Nguyễn Hoài An) are in Conflict.", "Cannot confirm: A13 (Nguyễn Hoài An) is still Pending Review." or "Cannot confirm: A12 (Mai Phương Thảo) is Shortlisted but has no row; generate the schedule again." The examples of `04-applications.md` leave no application Pending Review.

## Examples

Run this file alone, from top to bottom, on a freshly seeded server (`npm run seed`, then `npm start`) with the `APP_TODAY` of `server/.env.example`. The seed's campaign still accepts applications; A01–A08 are Shortlisted, A09–A11 Rejected, A12 and A13 Pending Review. The two preparation examples below shortlist A12 and reject A13 through `04-applications.md`, so A01–A08 and A12 are Shortlisted and nothing is Pending Review. The file also calls Close Applications (`02-campaigns.md`) and saving the interview setup (`03-interview-setup.md`).

Preparation — shortlist A12 (`04-applications.md`):

```http
PATCH /api/applications/A12/screening
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"status": "shortlisted"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application": {"id": "A12", "status": "shortlisted", "rejectionReason": null}}
```

Preparation — reject A13, studentB's application (`04-applications.md`):

```http
PATCH /api/applications/A13/screening
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"status": "rejected"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application": {"id": "A13", "status": "rejected", "rejectionReason": null}}
```

Example — before any generation:

```http
GET /api/campaigns/sab-2026/schedule
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"schedule": {"campaignId": "sab-2026", "status": "none", "params": null, "rows": [], "confirmedAt": null}}
```

Example — an applicant may not read the schedule:

```http
GET /api/campaigns/sab-2026/schedule
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "…"}}
```

Example — generate a draft while the campaign still accepts applications:

```http
POST /api/campaigns/sab-2026/schedule/generate
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"date": "2026-11-07", "start": "09:00", "end": "12:00", "slotMinutes": 20}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"schedule": {"campaignId": "sab-2026", "status": "draft", "params": {"date": "2026-11-07", "start": "09:00", "end": "12:00", "slotMinutes": 20}, "rows": [{"applicationId": "A03", "status": "proposed", …}, …], "confirmedAt": null}}
```

Example — confirmation is refused while applications are open and A08 is Unassigned:

```http
POST /api/campaigns/sab-2026/schedule/confirm
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CONFLICT", "message": "Cannot confirm: the campaign still accepts applications; A08 (Hoàng Thảo Vy) is Unassigned."}}
```

Example — the Executive closes applications early (`02-campaigns.md`):

```http
POST /api/executive/campaigns/sab-2026/close-applications
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"campaign": {…}}
```

Example — impossible generation values:

```http
POST /api/campaigns/sab-2026/schedule/generate
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"date": "2026-11-08", "start": "12:00", "end": "09:00", "slotMinutes": 25}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "…", "fields": {"date": "…", "end": "…", "slotMinutes": "…"}}}
```

Example — generate the draft: eight Proposed rows and A08 Unassigned (A08 chose 11:00–12:00, the Event Operations interviewer is free only until 11:00):

```http
POST /api/campaigns/sab-2026/schedule/generate
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"date": "2026-11-07", "start": "09:00", "end": "12:00", "slotMinutes": 20}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"schedule": {"campaignId": "sab-2026", "status": "draft", "params": {"date": "2026-11-07", "start": "09:00", "end": "12:00", "slotMinutes": 20}, "rows": [
{"interviewId": "I-A03", "applicationId": "A03", "applicantName": "Lê Thu Hà", "positionId": "p-content", "positionTitle": "Content Team Specialist", "status": "proposed", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00", "interviewerId": "u-int-content", "interviewerName": "Ngô Thanh Tâm", "roomId": "r-a", "roomName": "Room A (Media Lab)", "reason": null},
{"interviewId": "I-A04", "applicationId": "A04", "applicantName": "Trần Gia Huy", "positionId": "p-events", "positionTitle": "Event Operations Coordinator", "status": "proposed", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00", "interviewerId": "u-int-events", "interviewerName": "Phạm Minh Đức", "roomId": "r-b", "roomName": "Room B (Conference Room)", "reason": null},
{"interviewId": "I-A05", "applicationId": "A05", "applicantName": "Phạm Quốc Bảo", "positionId": "p-comms", "positionTitle": "Communications Officer", "status": "proposed", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00", "interviewerId": "u-int-comms", "interviewerName": "Lương Bảo Châu", "roomId": "r-c", "roomName": "Room C (Studio)", "reason": null},
{"interviewId": "I-A01", "applicationId": "A01", "applicantName": "Nguyễn Hoài An", "positionId": "p-content", "positionTitle": "Content Team Specialist", "status": "proposed", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00", "interviewerId": "u-int-content", "interviewerName": "Ngô Thanh Tâm", "roomId": "r-b", "roomName": "Room B (Conference Room)", "reason": null},
{"interviewId": "I-A06", "applicationId": "A06", "applicantName": "Đỗ Đức Thắng", "positionId": "p-events", "positionTitle": "Event Operations Coordinator", "status": "proposed", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00", "interviewerId": "u-int-events", "interviewerName": "Phạm Minh Đức", "roomId": "r-a", "roomName": "Room A (Media Lab)", "reason": null},
{"interviewId": "I-A02", "applicationId": "A02", "applicantName": "Nguyễn Hoài An", "positionId": "p-comms", "positionTitle": "Communications Officer", "status": "proposed", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00", "interviewerId": "u-int-comms", "interviewerName": "Lương Bảo Châu", "roomId": "r-a", "roomName": "Room A (Media Lab)", "reason": null},
{"interviewId": "I-A07", "applicationId": "A07", "applicantName": "Vũ Mai Linh", "positionId": "p-content", "positionTitle": "Content Team Specialist", "status": "proposed", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00", "interviewerId": "u-int-content", "interviewerName": "Ngô Thanh Tâm", "roomId": "r-b", "roomName": "Room B (Conference Room)", "reason": null},
{"interviewId": "I-A12", "applicationId": "A12", "applicantName": "Mai Phương Thảo", "positionId": "p-events", "positionTitle": "Event Operations Coordinator", "status": "proposed", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00", "interviewerId": "u-int-events", "interviewerName": "Phạm Minh Đức", "roomId": "r-c", "roomName": "Room C (Studio)", "reason": null},
{"interviewId": "I-A08", "applicationId": "A08", "applicantName": "Hoàng Thảo Vy", "positionId": "p-events", "positionTitle": "Event Operations Coordinator", "status": "unassigned", "start": null, "end": null, "interviewerId": null, "interviewerName": null, "roomId": null, "roomName": null, "reason": "No Event Operations interviewer is free in the windows Hoàng Thảo Vy chose (11:00–12:00)."}
], "confirmedAt": null}}
```

Example — Edit: move A02 to 09:20, the same time as A01 of the same applicant. Both rows become Conflict:

```http
PATCH /api/campaigns/sab-2026/schedule
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"rows": [{"applicationId": "A02", "start": "2026-11-07T09:20:00+07:00", "interviewerId": "u-int-comms", "roomId": "r-c"}]}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"schedule": {"campaignId": "sab-2026", "status": "draft", "params": {…}, "rows": [
{"interviewId": "I-A03", "applicationId": "A03", "applicantName": "Lê Thu Hà", "positionId": "p-content", "positionTitle": "Content Team Specialist", "status": "proposed", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00", "interviewerId": "u-int-content", "interviewerName": "Ngô Thanh Tâm", "roomId": "r-a", "roomName": "Room A (Media Lab)", "reason": null},
{"interviewId": "I-A04", "applicationId": "A04", "applicantName": "Trần Gia Huy", "positionId": "p-events", "positionTitle": "Event Operations Coordinator", "status": "proposed", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00", "interviewerId": "u-int-events", "interviewerName": "Phạm Minh Đức", "roomId": "r-b", "roomName": "Room B (Conference Room)", "reason": null},
{"interviewId": "I-A05", "applicationId": "A05", "applicantName": "Phạm Quốc Bảo", "positionId": "p-comms", "positionTitle": "Communications Officer", "status": "proposed", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00", "interviewerId": "u-int-comms", "interviewerName": "Lương Bảo Châu", "roomId": "r-c", "roomName": "Room C (Studio)", "reason": null},
{"interviewId": "I-A01", "applicationId": "A01", "applicantName": "Nguyễn Hoài An", "positionId": "p-content", "positionTitle": "Content Team Specialist", "status": "conflict", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00", "interviewerId": "u-int-content", "interviewerName": "Ngô Thanh Tâm", "roomId": "r-b", "roomName": "Room B (Conference Room)", "reason": "Overlaps I-A02 (A02, 09:20–09:40): same applicant Nguyễn Hoài An."},
{"interviewId": "I-A02", "applicationId": "A02", "applicantName": "Nguyễn Hoài An", "positionId": "p-comms", "positionTitle": "Communications Officer", "status": "conflict", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00", "interviewerId": "u-int-comms", "interviewerName": "Lương Bảo Châu", "roomId": "r-c", "roomName": "Room C (Studio)", "reason": "Overlaps I-A01 (A01, 09:20–09:40): same applicant Nguyễn Hoài An."},
{"interviewId": "I-A06", "applicationId": "A06", "applicantName": "Đỗ Đức Thắng", "positionId": "p-events", "positionTitle": "Event Operations Coordinator", "status": "proposed", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00", "interviewerId": "u-int-events", "interviewerName": "Phạm Minh Đức", "roomId": "r-a", "roomName": "Room A (Media Lab)", "reason": null},
{"interviewId": "I-A07", "applicationId": "A07", "applicantName": "Vũ Mai Linh", "positionId": "p-content", "positionTitle": "Content Team Specialist", "status": "proposed", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00", "interviewerId": "u-int-content", "interviewerName": "Ngô Thanh Tâm", "roomId": "r-b", "roomName": "Room B (Conference Room)", "reason": null},
{"interviewId": "I-A12", "applicationId": "A12", "applicantName": "Mai Phương Thảo", "positionId": "p-events", "positionTitle": "Event Operations Coordinator", "status": "proposed", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00", "interviewerId": "u-int-events", "interviewerName": "Phạm Minh Đức", "roomId": "r-c", "roomName": "Room C (Studio)", "reason": null},
{"interviewId": "I-A08", "applicationId": "A08", "applicantName": "Hoàng Thảo Vy", "positionId": "p-events", "positionTitle": "Event Operations Coordinator", "status": "unassigned", "start": null, "end": null, "interviewerId": null, "interviewerName": null, "roomId": null, "roomName": null, "reason": "No Event Operations interviewer is free in the windows Hoàng Thảo Vy chose (11:00–12:00)."}
], "confirmedAt": null}}
```

Example — confirming is refused while rows are Unassigned or in Conflict:

```http
POST /api/campaigns/sab-2026/schedule/confirm
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CONFLICT", "message": "…"}}
```

Example — + Assign Slot is refused when the interviewer is not free (BR-10):

```http
PATCH /api/campaigns/sab-2026/schedule
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"rows": [{"applicationId": "A08", "start": "2026-11-07T11:00:00+07:00", "interviewerId": "u-int-events", "roomId": "r-a"}]}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "…", "fields": {"rows[0].interviewerId": "…"}}}
```

Example — the Executive extends the Event Operations interviewer's availability to 11:20 in the interview setup (`03-interview-setup.md`):

```http
PUT /api/executive/campaigns/sab-2026/interview-setup
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "slotMinutes": 20, "roomIds": ["r-a", "r-b", "r-c"], "assignments": [{"interviewerId": "u-int-content", "positionIds": ["p-content"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:40:00+07:00"}]}, {"interviewerId": "u-int-comms", "positionIds": ["p-comms"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:00:00+07:00"}]}, {"interviewerId": "u-int-events", "positionIds": ["p-events"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}]}]}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"setup": {…}}
```

Example — Resolve and + Assign Slot: A02 back to 09:40, A08 to 11:00. No row is left in Conflict or Unassigned:

```http
PATCH /api/campaigns/sab-2026/schedule
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"rows": [{"applicationId": "A02", "start": "2026-11-07T09:40:00+07:00", "interviewerId": "u-int-comms", "roomId": "r-a"}, {"applicationId": "A08", "start": "2026-11-07T11:00:00+07:00", "interviewerId": "u-int-events", "roomId": "r-a"}]}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"schedule": {"campaignId": "sab-2026", "status": "draft", "params": {…}, "rows": […], "confirmedAt": null}}
```

Example — Approve & Confirm Schedule:

```http
POST /api/campaigns/sab-2026/schedule/confirm
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"schedule": {"campaignId": "sab-2026", "status": "confirmed", "params": {…}, "rows": […], "confirmedAt": "…"}}
```

Example — a confirmed schedule cannot be changed:

```http
PATCH /api/campaigns/sab-2026/schedule
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"rows": [{"applicationId": "A02", "start": "2026-11-07T10:00:00+07:00", "interviewerId": "u-int-comms", "roomId": "r-a"}]}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CONFLICT", "message": "…"}}
```

Example — nor generated again:

```http
POST /api/campaigns/sab-2026/schedule/generate
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"date": "2026-11-07", "start": "09:00", "end": "12:00", "slotMinutes": 20}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CONFLICT", "message": "…"}}
```

## Changes

- 2026-11-21: first version.
- 2026-12-03: this file runs alone on a fresh seed (PA#4 rubric, how we mark, step 5). It starts with two preparation requests through `04-applications.md`: shortlist A12 and reject A13 (the PA#4 seed adds studentB's A13, Pending Review). No endpoint, field or status changed.
