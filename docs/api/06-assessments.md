# Interview assessments

C10 lets an interviewer read assigned Confirmed interviews, open the assigned application's CV and submit one assessment per assigned Confirmed interview. The Executive may read assessments for managed applications; final decisions belong to 07-results.md. Rules follow the business description v1.1 (BR-10, BR-14) and FRONTEND.md, Product owner decisions (Assessment, Final decision, Publishing results).

## Endpoints

| Method | Path | Roles | Purpose |
|---|---|---|---|
| GET | /api/interviews | interviewer | Own assigned Confirmed interviews |
| GET | /api/interviews/:id | assigned interviewer | Authorized interview detail |
| GET | /api/interviews/:id/assessment | assigned interviewer, managed executive | Existing assessment or null |
| POST | /api/interviews/:id/assessment | assigned interviewer | Submit one assessment for a Confirmed assignment |

CV access reuses GET /api/applications/:id/cv in 04-applications.md; no additional endpoint is introduced.

## Shared authorization and errors

Every endpoint requires Authorization: Bearer <token>. Derive role/user from token. Follow README: 401 missing/invalid token; 403 wrong role or existing interview/application outside caller scope, including unconfirmed/unassigned access; 404 nonexistent interview/application. Resource denial body is {"error":{"code":"FORBIDDEN","message":"You may not access this resource."}}; missing body is {"error":{"code":"NOT_FOUND","message":"The resource was not found."}}. No private data appears in errors. Only 400 has fields; state conflicts 409, unexpected failures 500.

Assigned-interviewer access requires ALL of: authoritative schedule has status = "confirmed" and a non-null confirmedAt (05-schedule.md); the interview belongs to the current campaign and a real application; interviewerId equals token user ID; that interviewer is responsible for the application's position according to approved interview setup. Position qualification alone is insufficient. Neither a guessed interview/application ID nor draft scheduling grants access. A user responsible for multiple positions may read only the actual assigned applications. Department is not a substitute for the role or assignment. A schedule row stays status = "proposed" after confirmation; row status alone never grants access. Under the current seed int-content has no Communications position and must not read its interviews/CVs/assessments. Deny access while canonical assignment/confirmation cannot be verified.

Executive assessment read requires the interview's linked application/campaign to be within that Executive's managed scope, as in S1. Do not assume the executive role grants arbitrary campaign access. Applicants cannot read any assessment even after final results are Published. A public Pass/Fail decision does not publish interviewer comments, scores or recommendations. Exclude Executive internal note, other applicants' data, passwords, tokens, raw schedule drafts and final unpublished decisions from every projection. No static/public CV URL, token in URL or filesystem path is returned.

Unknown/repeated query parameters are 400 with fields {} and message "Query parameters are not supported.". GET requests have no body. Detail and assessment routes accept no query. Error mode retains the mock's existing 500 override for matched routes except sign-in; do not interpret that mode as an authorization test. Normal/empty/slow reads and form retries must keep their own loading/error/empty UI states without reload; this contract does not implement the UI.

## GET /api/interviews

Purpose: Interviewer Schedule for C10. Role: interviewer only. No path/body. Optional date query: a real ISO calendar date YYYY-MM-DD, filtered in Vietnam local time by interview start; impossible dates or empty/repeated date -> 400 fields.date. No interviewer/department/user selector or pagination is introduced. Invalid/unknown date is not silently converted to another day. Date omitted means all own Confirmed interviews in the active campaign; sorted by start instant ascending, then interview ID ascending. A syntactically valid date with no matches is an empty result, not 404.

Success 200: {interviews: [InterviewRead]}. Return [] for no assigned Confirmed interviews, before confirmation or in MOCK_MODE=empty. Never return draft times/rooms as placeholders. Count/empty behavior must derive from the authorized relation, not all position-qualified applicants. Errors 400/401/403/500 with the shared shape. For a missing canonical assignment store, positive access is blocked; no fabricated assignments are returned.

## GET /api/interviews/:id

Purpose: direct authorized interview detail. Required opaque non-empty path id; no query/body. Role: assigned interviewer with all resource checks above. Executive obtains interview IDs from GET /api/campaigns/:campaignId/schedule in 05-schedule.md, not an implicit detail-role expansion here. Success 200 {interview: InterviewRead}; errors 400/401/403/404/500. A single object stays an object in empty mode; no list fallback is invented.

### InterviewRead projection

| Field | Type and meaning |
|---|---|
| id | string; canonical I-<applicationId> from the Confirmed row in 05-schedule.md (for example I-A01) |
| applicationId, campaignId, positionId | strings; canonical linked records |
| interviewerId | string; the authenticated assigned interviewer, not a client selector |
| start, end | ISO 8601 timestamps with offset; both from the Confirmed assignment |
| room | exactly {id: string, name: string} |
| applicant | exactly {id: string, name: string, studentId: string}; only the assigned applicant |
| position | exactly {id: string, title: string} |
| assessmentSubmitted | boolean, derived from existence of the unique persisted assessment |

No additional lifecycle enum is introduced: all returned interviews are Confirmed by authorization. start/end allow display of upcoming/completed timing; they do not impose an interview-end-time submission guard. No note, statement, full application dump, assessment content or result is included in this schedule projection. An assigned interviewer may read and submit one valid assessment once the schedule is Confirmed.

### CV reuse

Read the authorized interview to obtain applicationId, then call GET /api/applications/:id/cv through the single authenticated API helper. Both calls independently enforce Confirmed assignment and token ownership. PDF metadata/content and 401/403/404 semantics remain those in S1; no new CV ID/resource or public URL is added. The server must verify assignment again on the PDF request; merely obtaining an applicationId once does not authorize later access. PDF example responses have no JSON body; the checker tests status only, so binary bytes, headers and rendering still need S3 tests.

## Assessment schema and read access

Assessment has exactly: id (opaque string), interviewId (string), applicationId (string), interviewerId (string), comment (string), scores ({fit: integer|null, communication: integer|null, motivation: integer|null}), recommendation (pass|fail|null), submittedAt (server ISO 8601 timestamp with offset).

Identity/linkage/time are always derived from the path, token and canonical assignment, not body fields. Null score/recommendation means not supplied, never an inferred score or decision. There is no averaging/ranking and recommendation is not the Executive's final recruitment result. Comments remain internal to the assigned interviewer and managed Executive after publication.

GET /api/interviews/:id/assessment: assigned interviewer OR managed Executive, no query/body. First authorize the actual Confirmed interview. Success 200 {assessment: Assessment|null}; null means this authorized interview has no assessment yet, not a hidden unauthorized record. Missing interview/application -> 404; existing out-of-scope access or wrong role/applicant -> 403; absent token -> 401; invalid query -> 400; server failure -> 500. Keeping the read on the interview resource avoids an extra assessment lookup/ID endpoint. A missing linked application is generic 404, not a partially redacted assessment.

## POST /api/interviews/:id/assessment

Purpose: create the single assessment for an assigned Confirmed interview. Required opaque path id; no query. Role: assigned interviewer only. Executive and applicant cannot submit on behalf of the interviewer. Content-Type application/json. No edit/delete/overwrite endpoint is defined.

| Body field | Required/type | Validation |
|---|---|---|
| comment | required string | Trim outer whitespace; must not be empty/whitespace-only; preserve internal whitespace. No invented minimum length/word count or scoring rubric, and no arbitrary comment maximum is introduced. |
| scores | optional object | Only fit, communication, motivation keys; each supplied value must be an integer 1 through 5 inclusive. Each metric is optional; do not require the whole set. A supplied null/string/fraction or unknown metric is 400 on scores or scores.<metric>. |
| recommendation | optional string | Exactly pass or fail (display Pass/Fail); other case/values/null are 400. Omission yields null in the read projection, not a default pass/fail. |

Only these three top-level fields are accepted; other fields -> 400 with that field's message. If scores is omitted or an empty object, all three read values are null; if partial, unprovided metrics remain null. Do not turn blanks into zero or fabricate missing values. Wrong JSON media type/malformed JSON -> 400 fields {} with a readable message. Missing comment and whitespace-only comment -> fields.comment. Score 0 or 6 -> fields.scores.<metric>. Unknown recommendation -> fields.recommendation. These details apply before a successful create; all failures leave persisted records unchanged.

Evaluation order (normal mode): authenticate/role -> canonical confirmed assignment/position/application/scope -> parse/validate JSON -> existing-assessment check -> atomic create. A duplicate valid request returns 409 CONFLICT with message "This interview already has an assessment." even if its values match. Do not append/replace a second record, change the first comment, refresh its submittedAt or update screening/final results. Concurrent submissions must enforce uniqueness atomically on interviewId. On conflict, refresh GET .../assessment and the schedule's assessmentSubmitted flag, retaining the entered form until the UI confirms what was saved. No machine reference/header extension is needed because the interview ID is already known.

Initial submission requires an authoritative Confirmed schedule, the actual assigned and position-qualified interviewer, and no existing assessment. There is no interview-end-time restriction: a valid first request may succeed while config.appToday is before interview start/end. This follows Minh's superseding #104 decision for rubric R8 and the one-clock C1-C11 run; Minh's BACKEND.md draft records the server reading of the PO's "completed interview" wording. The Confirmed application/note lock does NOT prohibit assessment/results operations. An existing unconfirmed interview returns 403; missing linked application returns 404. Derive submittedAt from config.appToday, never the browser or host clock. A missing/invalid authoritative timestamp is a server failure, not permission to invent a time: return 500 SERVER_ERROR without mutation.

Lifecycle: no extra guard prohibits initial assessment solely because results are Published. An assigned interviewer may submit once for the Confirmed assignment, even after publication; this never changes a published final decision. Existing assessments remain private. No editing/deletion is built. PO permits publication with missing assessments and does not explicitly prohibit late initial assessment; the initial-submission rule does not depend on the results status in 07-results.md.

Success 201 Created {assessment: Assessment}. The persisted row and subsequent read use the same ID/time and nullable fields. The frontend disables repeat submission while waiting and updates from the response without reload. Errors: 400 validation, 401 authentication, 403 role, 403 assignment denial, 404 missing, 409 duplicate, 500 unexpected server/time-source failure. Only 400 has fields. No mutation may change A01/A02 screening decisions, application data, note, schedule or final outcomes.

## Authorization matrix

| Caller | Own list | Interview detail | CV reuse | Read assessment | Submit assessment |
|---|---|---|---|---|---|
| Not signed in | 401 | 401 | 401 | 401 | 401 |
| Applicant | 403 | 403 | Own CV only under S1; not an interviewer grant | 403 even after publication | 403 |
| Managed Executive | 403; uses 05 schedule API | 403; uses 05 schedule API | Managed campaign under S1 | 200 object/null in managed scope | 403 |
| Assigned Confirmed interviewer, qualified for position | 200 own rows | 200 | 200 own assignment | 200 object/null | 201 if valid/no duplicate, otherwise 400/409 |
| Same-position but unassigned interviewer | 200 own rows only | 403 | 403 | 403 | 403 |
| Other department/position, e.g. int-content -> Communications | 200 own rows only | 403 | 403 | 403 | 403 |

The assigned-row condition is checked per interview. Existing unauthorized/unconfirmed resource -> 403; missing resource -> 404. Empty own list remains 200 with [].

## PA4 fresh-seed sequence and canonical 05/06/07 linkage

Run this file alone after fresh PA4 seed/start; do not execute 04 or 05 first. The preparation requests below use existing 04/02/03/05 endpoints to shortlist A12, reject seeded studentB A13, close intake, extend Event Operations availability, generate/resolve and confirm exactly nine rows. No application is created and no A14 is needed. A01–A08/A12 are Shortlisted; A09–A11/A13 are Rejected, with no Pending Review application. A08 remains inside real interviewer availability (BR-10). These calls require the corresponding implementations to be merged; their presence here is not a runtime PASS claim. The following is the final Confirmed mapping from 05, ordered by start then applicationId (all times UTC+7 on 2026-11-07):

| Interview | Application | Interviewer | Start–end | Room |
|---|---|---|---|---|
| I-A03 | A03 | u-int-content | 09:00–09:20 | r-a |
| I-A04 | A04 | u-int-events | 09:00–09:20 | r-b |
| I-A05 | A05 | u-int-comms | 09:00–09:20 | r-c |
| I-A01 | A01 | u-int-content | 09:20–09:40 | r-b |
| I-A06 | A06 | u-int-events | 09:20–09:40 | r-a |
| I-A02 | A02 | u-int-comms | 09:40–10:00 | r-a |
| I-A07 | A07 | u-int-content | 09:40–10:00 | r-b |
| I-A12 | A12 | u-int-events | 09:40–10:00 | r-c |
| I-A08 | A08 | u-int-events | 11:00–11:20 | r-a |

PA4 clock decision (#104, superseded on 2026-12-03 and applied here on 2026-12-04): every contract and the whole C1-C11 walk use the same default APP_TODAY=2026-10-20T10:00:00+07:00 from server/.env.example. Confirm does not advance time. Assessment requires Confirmed assignment and uniqueness, without waiting for interview end. Full acceptance still requires the unimplemented 04/06 routes.

This file has one body-less PDF response: T10, GET /api/applications/A01/cv. Under --strict-values, contract-check reports "the example shows no body" for that response. Verify PDF bytes and protected response headers separately; this file has no CSV response.
The existing T10 PDF response stays body-less; its bytes and headers need separate protected-transport verification.

Start with no assessments. T17 creates the comment-only assessment for I-A01; T18 rejects a duplicate without overwriting it; T22 creates I-A02 with optional scores/recommendation. Every failure leaves assessment state unchanged. End with exactly those two assessments: assessmentSubmitted is true only for I-A01/I-A02; the results projection in 07 derives hasAssessment by the same interviewId/applicationId relation (true for A01/A02, false for A03 and all other rows). A03 remains the first schedule/results row with hasAssessment false. Do not create an A03 assessment in this traversal.

Assessment recommendation is internal and never writes a final decision. In 07 the Executive independently selects Pass for A01 and Fail for A02, even though A02's recommendation is pass. Missing assessments do not prevent a decision or Publish Results once every required row has a final decision.

## Executable examples

Use a dedicated isolated DATABASE_URL and UPLOAD_DIR; stop any earlier server for this file first. From server/ in PowerShell (with JWT_SECRET already configured):

```powershell
npm.cmd run seed
npm.cmd start
```

In a second terminal run `node tools/contract-check.mjs --base http://localhost:3001 --only 06-assessments.md`. Keep the shared default APP_TODAY=2026-10-20T10:00:00+07:00 for this file as for every other contract. Do not override the clock for assessment, reseed midway or add a clock endpoint.

PA4 requires a fresh seed for this file. P01–P07 prepare state using documented APIs; T01 onward retain their original wire expectations, with the shared default clock described above. Do not run the unchanged whole 01–07 traversal against this per-file preparation.

### P01 Shortlist A12 from the fresh seed

```http
PATCH /api/applications/A12/screening
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"status":"shortlisted"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application":{"id":"A12","status":"shortlisted","rejectionReason":null}}
```

### P02 Reject seeded A13 without touching Student A applications

```http
PATCH /api/applications/A13/screening
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"status":"rejected"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application":{"id":"A13","status":"rejected","rejectionReason":null}}
```

### P03 Close applications through contract 02

```http
POST /api/executive/campaigns/sab-2026/close-applications
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"campaign":{"id":"sab-2026","acceptingApplications":false,...}}
```

### P04 Extend canonical setup availability through contract 03

```http
PUT /api/executive/campaigns/sab-2026/interview-setup
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"interviewDate":"2026-11-07","interviewWindows":[{"id":"w-0900","start":"2026-11-07T09:00:00+07:00","end":"2026-11-07T09:20:00+07:00"},{"id":"w-0920","start":"2026-11-07T09:20:00+07:00","end":"2026-11-07T09:40:00+07:00"},{"id":"w-0940","start":"2026-11-07T09:40:00+07:00","end":"2026-11-07T10:00:00+07:00"},{"id":"w-1000","start":"2026-11-07T10:00:00+07:00","end":"2026-11-07T10:20:00+07:00"},{"id":"w-1020","start":"2026-11-07T10:20:00+07:00","end":"2026-11-07T10:40:00+07:00"},{"id":"w-1040","start":"2026-11-07T10:40:00+07:00","end":"2026-11-07T11:00:00+07:00"},{"id":"w-1100","start":"2026-11-07T11:00:00+07:00","end":"2026-11-07T11:20:00+07:00"},{"id":"w-1120","start":"2026-11-07T11:20:00+07:00","end":"2026-11-07T11:40:00+07:00"},{"id":"w-1140","start":"2026-11-07T11:40:00+07:00","end":"2026-11-07T12:00:00+07:00"}],"slotMinutes":20,"roomIds":["r-a","r-b","r-c"],"assignments":[{"interviewerId":"u-int-content","positionIds":["p-content"],"availability":[{"start":"2026-11-07T09:00:00+07:00","end":"2026-11-07T10:40:00+07:00"}]},{"interviewerId":"u-int-comms","positionIds":["p-comms"],"availability":[{"start":"2026-11-07T09:00:00+07:00","end":"2026-11-07T10:00:00+07:00"}]},{"interviewerId":"u-int-events","positionIds":["p-events"],"availability":[{"start":"2026-11-07T09:00:00+07:00","end":"2026-11-07T11:20:00+07:00"}]}]}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"setup":{...}}
```

### P05 Generate through contract 05

```http
POST /api/campaigns/sab-2026/schedule/generate
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"date":"2026-11-07","start":"09:00","end":"12:00","slotMinutes":20}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"schedule":{"campaignId":"sab-2026","status":"draft",...}}
```

### P06 Preserve canonical A02 and A08 assignments

```http
PATCH /api/campaigns/sab-2026/schedule
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"rows":[{"applicationId":"A02","start":"2026-11-07T09:40:00+07:00","interviewerId":"u-int-comms","roomId":"r-a"},{"applicationId":"A08","start":"2026-11-07T11:00:00+07:00","interviewerId":"u-int-events","roomId":"r-a"}]}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"schedule":{"campaignId":"sab-2026","status":"draft",...}}
```

### P07 Confirm through contract 05 without assuming a clock change

```http
POST /api/campaigns/sab-2026/schedule/confirm
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"schedule":{"campaignId":"sab-2026","status":"confirmed","confirmedAt":"…",...}}
```

### T01 Only assigned Content interviews

```http
GET /api/interviews
Authorization: Bearer {{token:int-content}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"interviews":[{"id":"I-A03","applicationId":"A03","campaignId":"sab-2026","positionId":"p-content","interviewerId":"u-int-content","start":"2026-11-07T09:00:00+07:00","end":"2026-11-07T09:20:00+07:00","room":{"id":"r-a","name":"Room A (Media Lab)"},"applicant":{"id":"u-s-ha","name":"Lê Thu Hà","studentId":"24127118"},"position":{"id":"p-content","title":"Content Team Specialist"},"assessmentSubmitted":false},{"id":"I-A01","applicationId":"A01","campaignId":"sab-2026","positionId":"p-content","interviewerId":"u-int-content","start":"2026-11-07T09:20:00+07:00","end":"2026-11-07T09:40:00+07:00","room":{"id":"r-b","name":"Room B (Conference Room)"},"applicant":{"id":"u-studenta","name":"Nguyễn Hoài An","studentId":"24127301"},"position":{"id":"p-content","title":"Content Team Specialist"},"assessmentSubmitted":false},{"id":"I-A07","applicationId":"A07","campaignId":"sab-2026","positionId":"p-content","interviewerId":"u-int-content","start":"2026-11-07T09:40:00+07:00","end":"2026-11-07T10:00:00+07:00","room":{"id":"r-b","name":"Room B (Conference Room)"},"applicant":{"id":"u-s-linh","name":"Vũ Mai Linh","studentId":"25127033"},"position":{"id":"p-content","title":"Content Team Specialist"},"assessmentSubmitted":false}]}
```

### T02 Empty date filter

```http
GET /api/interviews?date=2026-11-08
Authorization: Bearer {{token:int-content}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"interviews":[]}
```

### T03 List requires authentication

```http
GET /api/interviews
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error":{"code":"UNAUTHENTICATED","message":"Sign in first."}}
```

### T04 Applicant cannot read assigned schedules

```http
GET /api/interviews
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error":{"code":"FORBIDDEN","message":"Your role may not do this."}}
```

### T05 Assigned detail

```http
GET /api/interviews/I-A01
Authorization: Bearer {{token:int-content}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"interview":{"id":"I-A01","applicationId":"A01","campaignId":"sab-2026","positionId":"p-content","interviewerId":"u-int-content","start":"2026-11-07T09:20:00+07:00","end":"2026-11-07T09:40:00+07:00","room":{"id":"r-b","name":"Room B (Conference Room)"},"applicant":{"id":"u-studenta","name":"Nguyễn Hoài An","studentId":"24127301"},"position":{"id":"p-content","title":"Content Team Specialist"},"assessmentSubmitted":false}}
```

### T06 Content interviewer cannot read Communications interview

```http
GET /api/interviews/I-A02
Authorization: Bearer {{token:int-content}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error":{"code":"FORBIDDEN","message":"You may not access this resource."}}
```

### T08 Unknown interview

```http
GET /api/interviews/I-missing
Authorization: Bearer {{token:int-content}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error":{"code":"NOT_FOUND","message":"The resource was not found."}}
```

### T09 Content interviewer cannot read Communications CV

```http
GET /api/applications/A02/cv
Authorization: Bearer {{token:int-content}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error":{"code":"FORBIDDEN","message":"You may not access this resource."}}
```

### T10 Assigned Content CV reuses the existing endpoint

```http
GET /api/applications/A01/cv
Authorization: Bearer {{token:int-content}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/pdf
```

### T11 Authorized interview has no assessment yet

```http
GET /api/interviews/I-A01/assessment
Authorization: Bearer {{token:int-content}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"assessment":null}
```

### T12 Missing comment

```http
POST /api/interviews/I-A01/assessment
Authorization: Bearer {{token:int-content}}
Content-Type: application/json

{}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error":{"code":"VALIDATION_ERROR","message":"Some fields are not valid.","fields":{"comment":"Enter an assessment comment."}}}
```

### T17 Submit only required written comment

```http
POST /api/interviews/I-A01/assessment
Authorization: Bearer {{token:int-content}}
Content-Type: application/json

{"comment":"Clear examples of content work."}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"assessment":{"id":"…","interviewId":"I-A01","applicationId":"A01","interviewerId":"u-int-content","comment":"Clear examples of content work.","scores":{"fit":null,"communication":null,"motivation":null},"recommendation":null,"submittedAt":"…"}}
```

### T18 Second submission conflicts without overwriting

```http
POST /api/interviews/I-A01/assessment
Authorization: Bearer {{token:int-content}}
Content-Type: application/json

{"comment":"A different comment must not overwrite the first."}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error":{"code":"CONFLICT","message":"This interview already has an assessment."}}
```

### T19 Read original submitted assessment

```http
GET /api/interviews/I-A01/assessment
Authorization: Bearer {{token:int-content}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"assessment":{"id":"…","interviewId":"I-A01","applicationId":"A01","interviewerId":"u-int-content","comment":"Clear examples of content work.","scores":{"fit":null,"communication":null,"motivation":null},"recommendation":null,"submittedAt":"…"}}
```

### T20 Managed Executive reads assessment

```http
GET /api/interviews/I-A01/assessment
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"assessment":{"id":"…","interviewId":"I-A01","applicationId":"A01","interviewerId":"u-int-content","comment":"Clear examples of content work.","scores":{"fit":null,"communication":null,"motivation":null},"recommendation":null,"submittedAt":"…"}}
```

### T21 Applicant cannot read internal assessment

```http
GET /api/interviews/I-A01/assessment
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error":{"code":"FORBIDDEN","message":"Your role may not do this."}}
```

### T22 Optional scores and recommendation

```http
POST /api/interviews/I-A02/assessment
Authorization: Bearer {{token:int-comms}}
Content-Type: application/json

{"comment":"Explained partner communication clearly.","scores":{"fit":1,"communication":3,"motivation":5},"recommendation":"pass"}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"assessment":{"id":"…","interviewId":"I-A02","applicationId":"A02","interviewerId":"u-int-comms","comment":"Explained partner communication clearly.","scores":{"fit":1,"communication":3,"motivation":5},"recommendation":"pass","submittedAt":"…"}}
```

### T24 Cannot submit for another interviewer

```http
POST /api/interviews/I-A02/assessment
Authorization: Bearer {{token:int-content}}
Content-Type: application/json

{"comment":"Not my assigned interview."}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error":{"code":"FORBIDDEN","message":"You may not access this resource."}}
```

### T25 List reflects saved assessment; A03 remains missing

```http
GET /api/interviews
Authorization: Bearer {{token:int-content}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"interviews":[{"id":"I-A03","applicationId":"A03","campaignId":"sab-2026","positionId":"p-content","interviewerId":"u-int-content","start":"2026-11-07T09:00:00+07:00","end":"2026-11-07T09:20:00+07:00","room":{"id":"r-a","name":"Room A (Media Lab)"},"applicant":{"id":"u-s-ha","name":"Lê Thu Hà","studentId":"24127118"},"position":{"id":"p-content","title":"Content Team Specialist"},"assessmentSubmitted":false},{"id":"I-A01","applicationId":"A01","campaignId":"sab-2026","positionId":"p-content","interviewerId":"u-int-content","start":"2026-11-07T09:20:00+07:00","end":"2026-11-07T09:40:00+07:00","room":{"id":"r-b","name":"Room B (Conference Room)"},"applicant":{"id":"u-studenta","name":"Nguyễn Hoài An","studentId":"24127301"},"position":{"id":"p-content","title":"Content Team Specialist"},"assessmentSubmitted":true},{"id":"I-A07","applicationId":"A07","campaignId":"sab-2026","positionId":"p-content","interviewerId":"u-int-content","start":"2026-11-07T09:40:00+07:00","end":"2026-11-07T10:00:00+07:00","room":{"id":"r-b","name":"Room B (Conference Room)"},"applicant":{"id":"u-s-linh","name":"Vũ Mai Linh","studentId":"25127033"},"position":{"id":"p-content","title":"Content Team Specialist"},"assessmentSubmitted":false}]}
```

### T26 Cannot select another interviewer via query

```http
GET /api/interviews?interviewerId=u-int-comms
Authorization: Bearer {{token:int-content}}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error":{"code":"VALIDATION_ERROR","message":"Query parameters are not supported.","fields":{}}}
```

## Separately prepared lifecycle and validation cases

These cases use controlled server state and are not executable http fences in the per-file normal sequence. No test-only endpoint or host-clock dependency is introduced.

### T16 Confirmed assignment accepts an assessment at the shared default clock

In a separate isolated test, prepare the same canonical Confirmed schedule (status confirmed, confirmedAt set), actual I-A07 assignment to u-int-content, linked A07 and no assessment for I-A07. Keep APP_TODAY=2026-10-20T10:00:00+07:00, the same value used for all contracts. A valid initial assessment is accepted although the interview starts later; there is no end-time 409. This separate case must not create an A03/A07 assessment during the normal P01-T26 traversal.

```text
POST /api/interviews/I-A07/assessment
Authorization: Bearer {{token:int-content}}
Content-Type: application/json

{"comment":"Useful discussion."}

HTTP/1.1 201 Created
Content-Type: application/json

{"assessment":{"id":"…","interviewId":"I-A07","applicationId":"A07","interviewerId":"u-int-content","comment":"Useful discussion.","scores":{"fit":null,"communication":null,"motivation":null},"recommendation":null,"submittedAt":"2026-10-20T10:00:00+07:00"}}
```

Read back the same assessment; a second valid submission returns 409 without overwriting it. Restore the separate fixture before another traversal.

- Before confirmation, GET /api/interviews returns 200 with {"interviews":[]}; direct access to an existing unconfirmed interview or its CV/assessment returns 403. For a Confirmed schedule, a position-qualified but unassigned interviewer still receives 403 for another interview/CV/assessment. Qualification alone never grants access.
- Missing interview or linked application: detail, assessment read and submit return generic 404 without mutation or private data; POST /api/interviews/I-missing/assessment with a valid comment also returns 404.
- Validation: whitespace-only comment returns 400 fields.comment; score 0/6, null, string, fraction or unknown metric returns 400 on scores or scores.<metric>; recommendation other than pass/fail returns 400 fields.recommendation. Unknown top-level fields, malformed JSON/media type and invalid/repeated date query follow the validation rules above. Partial/omitted scores persist missing metrics as null.
- Executive may read only a managed Confirmed assessment, including null, and cannot submit; applicant may never read or submit an internal assessment. Wrong role is 403 with message "Your role may not do this."; existing out-of-scope resource is 403 with message "You may not access this resource.".
- After results Published, assigned/managed assessment reads remain private; applicant read remains 403. A first valid assessment for a Confirmed assignment is allowed and does not alter the published final decision; duplicates remain 409.
- normal/slow preserve the same authorization and data. empty returns {"interviews":[]} for the list; an existing authorized detail stays an object and an absent assessment stays null. error returns 500 {"error":{"code":"SERVER_ERROR","message":"The server failed (MOCK_MODE=error)."}} for matched routes except sign-in; this override is not an authorization test.
- CV example T10 compares status only in contract-check. Protected PDF bytes, headers, rendering, concurrent uniqueness, shared-clock timestamps and mode behavior require runtime verification in S3.

## Changes

- 2026-11-21: created S2 assessment/interview read draft with four proposed endpoints, 27 fixture-dependent executable pairs, separate lifecycle cases and explicit assignment/time/registration blockers. No API PASS, cross-owner schema approval, mock/data/clock change or S1 edit is claimed.

- 2026-11-21: finalized design; aligned T06/T07/T09/T23/T24 to README 403/404; removed unrequired Published guard for initial assessment; retained 27 pairs and A08/Confirmed/clock dependencies. No shared-file or runtime change.

- 2026-11-21: reconciled against Minh 047a999 discussion prep; no endpoint collision, no canonical interviewId defined, confirmed/hasAssessment joins specified as dependencies; preserved A08/clock/business-rule concerns. Draft prep publication only, registration pending.

- 2026-11-24: formalized the four C10 endpoints after review #26; removed prep/decision registers, replaced fixture IDs and all assignment/time/room/list data with 05's canonical I-<applicationId> mapping, and adopted the shared post-Confirm clock. Reduced 27 executable pairs to 20 while retaining validation/lifecycle cases separately; T16 now explicitly tests a Confirmed interview before end and at the exact boundary. Preserved A01/A02 assessments and A03 without assessment for 07; recommendation remains separate from final decision. Registered four endpoints in README; no mock/frontend implementation.
- 2026-12-03 (#104): add fresh-seed preparation P01–P07 through existing 04/02/03/05 signatures; handle seeded studentB A13, no new application/A14, preserve canonical I-<applicationId> linkage and the nine-row mapping. Each PA4 file now specifies its own state preparation instead of relying on a preceding 04/05 traversal.
- 2026-12-03 (#104): explicitly block PA4 successful-assessment execution and dependent examples pending Minh's clock decision; keep the now >= interview-end guard, HTTP statuses, privacy and wire examples unchanged. Confirm does not imply time advancement; no reset/clock endpoint introduced.
- 2026-12-03 (#104): record Minh's binary PDF/CSV strict-checker limitation, retain body-less PDF example and require independent bytes/header checks; distinguish PA3 mock behavior from unimplemented/default-clock PA4 runtime acceptance.

- 2026-12-03 (#104, P5): apply Minh's per-file fresh-seed startup clock (2026-11-07T12:00:00+07:00), remove clock blocker and stale T16 wording, and scope the binary-checker note to this file's single T10 PDF. HTTP examples, statuses and interview-end guard are preserved.

- 2026-12-04 (#104, P8-P9): supersede the per-file November 7 startup clock and interview-end guard. Use the shared default APP_TODAY=2026-10-20T10:00:00+07:00 for every contract/C1-C11; require Confirmed schedule, actual assigned qualified interviewer and one atomic submission. Remove the not-ended 409 and turn separate T16 into a positive shared-clock case. Existing executable HTTP requests/responses, P01-P07, private projections and the T10 PDF-checker note stay unchanged; full 04/06 runtime acceptance remains pending implementation.
