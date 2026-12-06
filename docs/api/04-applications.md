# Applications

C5 submission, C6 My Applications and C7 Executive review. Base path, Bearer
authentication and the common error envelope follow [README.md](README.md).
Business rules: ClubFlow business description v1.1 BR-03-09/14 and the application
form, availability, CV access and rejection decisions in FRONTEND.md.

## Endpoints

| Method | Path | Roles |
|---|---|---|
| POST | /api/applications | applicant |
| GET | /api/applications | applicant owner, managed executive |
| GET | /api/applications/:id | applicant owner, managed executive |
| GET | /api/applications/:id/cv | applicant owner, managed executive, assigned Confirmed interviewer |
| GET | /api/applications/statistics | managed executive |
| GET | /api/applications/export.csv | managed executive |
| PATCH | /api/applications/:id/note | managed executive |
| PATCH | /api/applications/:id/screening | managed executive |

IDs are opaque, nonempty strings. Literal statistics/export.csv paths are not
application IDs. Only these eight signatures are defined; there is no separate
upload or applicant-list endpoint and no /api/applications/export alias.

## Authorization, errors and privacy

Derive role and user from the Bearer token, never a body, path role or query.
Authenticate and check endpoint role, validate queries, resolve resources, then
check resource ownership before serialization or mutation. Applicant ownership
means token user ID equals application.applicantId. Executive scope is the
managed club/campaign (one club in this version). Interviewers cannot read the
collection or application-detail JSON; their assigned CV access is below.

| Status | Code | Meaning |
|---|---|---|
| 400 | VALIDATION_ERROR | Missing/invalid fields, multipart/JSON or query; error.fields maps each invalid field to its message |
| 401 | UNAUTHENTICATED | Missing/invalid token |
| 403 | FORBIDDEN | Wrong role or an existing resource outside the caller's scope |
| 404 | NOT_FOUND | Missing campaign, position, application or unavailable CV |
| 409 | CONFLICT | Duplicate, intake closed, invalid screening transition or Confirmed edit lock |
| 500 | SERVER_ERROR | Unexpected failure; do not disguise a failed canonical-data read as null or zero |

Only 400 carries fields. Malformed media/body and unsupported query failures use
fields:{}; field errors use the names defined below. Resource denial is
{"error":{"code":"FORBIDDEN","message":"You may not access this resource."}};
missing resource is
{"error":{"code":"NOT_FOUND","message":"The resource was not found."}}.
Errors never disclose another owner's contact, note, filename or assignment.
Failures are atomic. Reads have no body and do not mutate state.
Only the Executive detail/note reply may expose the internal note. Explicit
allowlists exclude passwords, tokens, assessments, unpublished decisions and
draft assignments from applicant responses. Use Cache-Control: private, no-store
on protected reads, including errors. Never return public CV URLs or file paths.

## POST /api/applications

Applicant only. One multipart/form-data request creates the application and CV;
the client supplies the boundary through FormData/curl, not a hard-coded header.
Response is application/json. No query parameters.

| Multipart field | Required/type | Validation |
|---|---|---|
| campaignId | yes, text | Nonblank; must resolve to the published campaign |
| positionId | yes, text | Nonblank; must resolve in that campaign's published positions |
| email | yes, text | Trim; nonblank and matches /^[^\s@]+@[^\s@]+\.[^\s@]+$/; no school-domain verification |
| phone | yes, text | Nonblank after trim; preserve internal spaces/international prefix; no additional digit-count restriction |
| statement | yes, text | Trim; nonblank; at most 300 whitespace-separated words |
| windowIds | yes, text containing JSON string array | At least three distinct nonblank IDs belonging to the campaign's offered windows |
| cv | yes, exactly one file | Nonempty file whose first bytes are %PDF-; at most 5,242,880 bytes. Neither the file name nor the declared part type (Content-Type) is checked: the name is display metadata, and the server stores the file under a name it makes up. The %PDF- check is a signature check, not a full PDF structure check |

Every listed field occurs once; repeated fields, malformed windowIds JSON,
non-string/duplicate/unknown IDs and missing file are 400 on that field.
windowIds is one JSON array field, not repeated multipart parts. Split a trimmed
statement using /\s+/u: exactly 300 words is valid, 301 is not. Punctuation inside
a token does not add words. The exact 5 MB boundary is accepted.
Wrong media type or malformed multipart is 400 with fields:{}.

### Profile, campaign and submission state

The server obtains applicantId, full name, studentId and faculty from the token's
account; unlisted body fields cannot override server-owned identity, ID, time,
role or screening status. Ignore unlisted multipart fields. The applicant user
schema in PR #52's version of 01-auth.md supplies name, studentId, faculty,
email and phone through login and GET /api/auth/me. That profile extension is
present on PA4 main through M-3 (#117); use the authenticated account projection. C5 shows the first
three read-only; email/phone remain editable and are stored for this application,
without editing the account.

Public GET /api/campaigns/:campaignId in 02 provides the published positions and
canonical interviewWindows owned by 03. Never validate against unpublished
working-draft/Preview positions or stale setup copies. Stable campaign/position/
window IDs preserve existing references. Applicant availability is membership
in offered windows, not interviewer availability or a reserved appointment.

In normal mode evaluate: token/role -> multipart -> required identifiers and
resource lookup -> remaining field validation -> duplicate -> intake -> create.
Missing identifiers are 400; unknown campaign or a position not belonging to it
is 404. A valid new application requires a published campaign, now >= opensAt,
now < closesAt, no closedEarlyAt and a schedule that is not Confirmed. Use the
authoritative server time (`config.appToday` on PA4), never the browser/host clock.
The PA4 sample APP_TODAY is 2026-10-20T10:00:00+07:00; clock.json and the
post-Confirm clock transition describe only the PA3 mock.

Uniqueness is (applicantId, campaignId, positionId), including CV-rejected
records. A valid duplicate returns 409 before the intake check and changes
nothing, including timestamps/files. This also covers concurrent/double submits.
Message: "You already applied for this position (<applicationId>).", using the
existing application's ID; for seeded Content application A01 the exact message
is "You already applied for this position (A01).". Preserve the error envelope:
409 has only error.code = CONFLICT and error.message, without a fields or
applicationId extension. The client may read its own GET /api/applications,
match campaignId + positionId locally, and open the existing detail route.
No Location header is required. A different position is allowed; recruitment
quota is not an intake cap.
A nonduplicate request when intake is closed returns 409:
"This campaign is not accepting applications."

Success 201 returns {application:{id,campaignId,positionId,applicantId,submittedAt,
status,email,phone,statement,windowIds,cv:{fileName,sizeBytes}}}.
status is submitted, id/time are server-owned, submittedAt is an offset ISO
timestamp, contacts/statement are trimmed and internal statement whitespace is
preserved. sizeBytes counts file bytes, not multipart overhead.
A failed upload leaves no partial application. Preserve form values and the
selected File after an error; submit must not send twice while pending.

## Read projections and lifecycle

| Projection | Fields |
|---|---|
| Application summary | id, campaignId, applicantId, positionId, submittedAt, status, campaign:{id,name}, position:{id,title}, interview, result |
| Applicant detail | Summary plus email, phone, statement, windowIds, cv:{fileName,sizeBytes} or null, applicant:{name,studentId,faculty}, rejectionReason |
| Executive list row | Summary plus applicant:{name,studentId,faculty}, email, phone |
| Executive detail | Applicant detail plus note (default ""), reviewLocked (boolean) |

status is the CV-screening enum submitted/shortlisted/rejected, never a combined
schedule/result status. Display Pending Review/Shortlisted/Rejected at CV
screening. rejectionReason is the explicitly public reason only when rejected,
otherwise null; it is never copied from the internal note. Saved screening
status visibility follows the team interpretation recorded in FRONTEND.md.

Join canonical schedule/results strictly by applicationId, never applicantId.
A01/A02 can have different appointments and decisions. 05 identifies interviews
as I-<applicationId> and exposes schedule.status none/draft/confirmed. Until
schedule.status === "confirmed", interview is null even for a proposed row.
After confirmation, the matching assigned row supplies exactly
{start,end,room:{id,name}}. Row status proposed does not itself mean Confirmed;
do not check row.status === "confirmed". Missing/rejected/unscheduled rows have
null interview. No interviewer identity or draft details are added to C6.

Until 07 results.status === "published", result is null even when the Executive
saved a decision. After publication it is the matching application's decision
pass/fail. Interviewer recommendation is not that decision. A CV-rejected
application has null final result and uses its screening status/rejectionReason.
Assessment comments/scores stay private. Applicants read both projections through
applications; they never call Executive-only schedule/results endpoints.
Unavailable canonical data is 500, not a false null/empty success.

### GET /api/applications (applicant)

No query parameters; return all own summaries sorted by submittedAt ascending,
then id ascending. Success 200 {applications:[ApplicationSummary]}; no matches
or empty mode returns []. Unknown/repeated parameters, including applicantId,
role or includeNotes, are 400 fields:{} with "Query parameters are not supported."
Errors: 400/401/403/500.

### GET /api/applications/:id

No query; success 200 {application:ApplicantDetail|ExecutiveDetail} in authorized
scope. Closed intake/Confirmed state does not block authorized reads.
Errors: 400/401/403/404/500.

### GET /api/applications/:id/cv

No query. Applicant owner and managed Executive may read; an interviewer needs
the matching actual row in the authoritative Confirmed schedule, with
row.interviewerId equal to token user ID and row.applicationId equal to this
application. Position qualification, availability, draft assignment or a guessed
ID is insufficient. Recheck access on every CV request. Existing unconfirmed or
unassigned access is 403; missing application/CV metadata/bytes is 404.

Success 200 returns raw PDF bytes, Content-Type: application/pdf,
Content-Disposition: inline; filename="cv.pdf", Cache-Control: private, no-store.
An authenticated helper may create/revoke a local Blob URL. Direct navigation
without a Bearer header is 401; no query token or public static link is defined.
Errors: 400/401/403/404/500. The mock may use a readable protected PDF stand-in
with honest metadata; the checker compares only status for body-less PDF replies.

## Executive list, statistics and export

Executive endpoints require managed campaign scope. Unknown or repeated queries
are 400 (fields:{} for unknown/repeated keys); invalid known values use their
query name. Paths with :id accept no queries.

### GET /api/applications (executive)

| Query | Type/default | Rule |
|---|---|---|
| campaignId | required string | Nonblank managed campaign; missing 400, unknown 404, out of scope 403 |
| q | optional string, default empty | At most 100 Unicode code points after trim/whitespace collapse |
| positionId | optional string | Nonblank existing position in selected campaign; unknown 404, out of scope 403 |
| status | optional string | submitted, shortlisted or rejected; blank/unknown 400 |
| sortBy | optional string, default submittedAt | submittedAt, applicantName, positionTitle or status; any other value (including blank) is 400 fields.sortBy |
| sortOrder | optional string, default asc | asc or desc; any other value (including blank) is 400 fields.sortOrder |
| page | optional integer text, default 1 | Positive base-10 integer, no sign/fraction/exponent/leading zero; <= Number.MAX_SAFE_INTEGER |
| pageSize | optional integer text, default 10 | Same format; 1 through 100 |

Unknown sortBy/sortOrder values are never interpolated into SQL or silently
replaced with defaults. Their field messages are "Choose a supported sort field."
and "Choose asc or desc." respectively. Export uses the same validation.

Search is literal substring matching of each application's id, applicant name,
studentId or application contact email; never note/statement. Normalize query
and candidate using NFD, remove combining marks, map Vietnamese d/D with stroke
to d, lowercase, trim and collapse whitespace. Multiple words remain one
substring; no regex/fuzzy/OR search. Empty q means no search.
Filter/search are ANDed on the authorized campaign relation. Sort before paging:
text uses the same normalized Unicode code-point comparison; submittedAt uses
parsed instants, status its enum string. Break every primary tie by id ascending,
including descending primary sort.

Success 200 {applications:[ExecutiveListRow],
pagination:{page,pageSize,totalItems,totalPages}}. Counts are before pagination;
totalPages = ceil(totalItems/pageSize), or 0 with no matches. A page beyond the
last returns [] with honest nonzero totals, without clamping. No note, statement,
CV bytes or assessment is in a list row. Errors: 400/401/403/404/500.

### GET /api/applications/statistics

Accept campaignId,q,positionId,status with the same filters/validation;
sortBy,sortOrder,page,pageSize are unsupported. Success 200:
{totalApplications,totalApplicants,byStatus:{submitted,shortlisted,rejected}},
all nonnegative integers across the whole filtered relation. Count distinct
applicantId for people, records for applications; byStatus sums to totalApplications.
In empty mode derive counts/pagination from an empty relation before serialization:
all counts are 0, not stale values hidden behind a late list transform.
Errors: 400/401/403/404/500.

### GET /api/applications/export.csv

Accept campaignId,q,positionId,status,sortBy,sortOrder with list semantics;
page/pageSize are 400. Export every filtered row in sort order, not the visible
page. Success 200, Content-Type: text/csv; charset=utf-8,
Content-Disposition: attachment; filename="clubflow-applications.csv",
Cache-Control: private, no-store. Errors are JSON 400/401/403/404/500.

Columns: id,applicantName,studentId,email,campaignId,campaignName,positionId,
positionTitle,submittedAt,status. Exclude note, statement, file/URL/path, phone,
availability, assessment and unpublished result. UTF-8 BOM, CRLF record separators,
header always present; quote every cell and double internal quotes. Preserve
embedded commas/newlines. Before escaping, prefix an ASCII apostrophe when the
first non-whitespace character is =,+,-,@ or the original first character is
tab/CR/LF. Do not change stored data. Empty export is BOM + header + CRLF.
The body-less checker example checks status, not CSV bytes/headers.

## Executive mutations

### PATCH /api/applications/:id/note

Required JSON {note:string}; "" clears, missing/null/non-string is 400 fields.note.
Maximum 2,000 Unicode code points; preserve the exact string. Render as text.
Success 200 {application:{id,note}}. Changes only that application's private note.
No query. Errors: 400/401/403/404/409/500.

### PATCH /api/applications/:id/screening

Required JSON status shortlisted/rejected; optional rejectionReason null/string,
trimmed, <=500 Unicode code points. Blank becomes null. A nonnull reason with
shortlisted is 400 fields.rejectionReason; invalid status is fields.status.
Allowed transitions: submitted -> shortlisted/rejected. Before Confirmed,
repeating the same target is 200 without mutation; an omitted reason retains
the existing reason, a different supplied reason is 409. No switch/undo/reset
from shortlisted/rejected is provided. These are the existing minimal workflow,
not a new PO mandate. Success 200 {application:{id,status,rejectionReason}}.
The public reason is separate from note and no final decision is changed.
No query. Errors: 400/401/403/404/409/500.

Both mutations require a managed Executive; wrong JSON media type/malformed JSON
or non-object is 400 fields:{}; invalid fields use their named key. Confirmed
locks all application/note/screening edits, including same-target retries, with
409 and no mutation. Intake closure alone does not lock screening. Reads and
later interview assessments/final decisions remain separate operations.

### PA4 upload fixtures and oversized-CV errors

For a field-level PDF/size/statement/window violation, retain the existing
400 VALIDATION_ERROR envelope and named fields, including a CV of 5,242,881
bytes. Map an upload-library file-size refusal to that contract; do not expose
its raw exception. The exact 5,242,880-byte boundary remains accepted.

The checker consumes `sh` curl examples and generates bytes for
`@{{file:cv.pdf:200KB}};type=application/pdf` (200 KB = 204,800 bytes),
`{{file:cv.pdf:5MB}}` and `{{file:cv.pdf:5242881B}}`. These placeholders are
checker syntax, not shell expansion: for manual curl use a real synthetic PDF
path of the stated size. The generated PDF stand-in is not a real student CV.

Minh confirmed in #104 on 2026-12-03 that oversized CVs, including 5 MB + 1 byte, return 400 VALIDATION_ERROR with fields.cv. Map the Multer file-size error to this field-level shape; do not return 413.

Responses to `/cv` and `export.csv` are binary/CSV. `contract-check` compares JSON bodies only, so under `--strict-values` these three lines report "the example shows no body"; status and headers are the contract.
Keep the two PDF/CSV response examples body-less and test actual Content-Type,
Content-Disposition, private/no-store headers, PDF signature and CSV bytes
separately. The current checker does not assert those headers; this note does
not claim that a status-only PASS verifies transport.

## Executable examples

Run this file alone with `--only 04-applications.md`, after a fresh PA4 seed
and server start. Do not run 02/03/05/06 examples first. Authentication bootstrap
uses documented 01 sign-in. The seed already supplies published sab-2026, its
stable positions/windows, open intake at sample APP_TODAY, schedule none,
A01–A12 plus studentB/u-studentb's A13 (p-events, submitted).

The valid Student A Events submission is intended to receive sequential fixture
A14. This is the agreed fixture expectation after seeded A13, not a verified
PA4 allocator implementation; all clients treat returned IDs as opaque. The
POST acknowledgement/list keep opaque IDs, while later A14 requests require
that fixture allocation. If actual allocation differs, stop and coordinate
with Minh before claiming this traversal passed. Do not rewrite seed to fit it.

The seed PDF is a shared 695-byte synthetic file. Merged PR #152 makes
server/src/seed.js derive cv_size_bytes from that file's actual byte length;
the seeded A01/A02 examples therefore use sizeBytes = 695. New uploads retain
their actual byte count, including 5,242,880 for the accepted boundary example.
PDF bytes, Content-Length and protected headers still need runtime verification.

A01 seed note is "Check portfolio examples at interview.". Example 23 writes a
different note; 29 exercises clearing and 33 restores the seed note. No private
note enters applicant/interviewer projections. A01/A02 screening stays unchanged.

After creation: 14 applications/12 distinct applicants, submitted=3,
shortlisted=8, rejected=3. After 26/27: submitted=1, shortlisted=9, rejected=4.
Example 31 rejects seeded studentB A13 separately; final totals are 14/12,
submitted=0, shortlisted=9, rejected=5. Only A01–A08/A12 proceed to 05.

These PA4 fixtures intentionally differ from the unchanged PA3 mock (12 seed
applications, no studentB). An original-mock run is a compatibility diagnostic,
not proof of PA4 acceptance. Run each PA4 file from its own seed; the old
single-process 01–07 traversal is not an acceptance command for these updates.

### P00 Verify fresh PA4 campaign and seed application

```http
GET /api/campaigns/sab-2026
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"campaign":{"id":"sab-2026","acceptingApplications":true,...}}
```

```http
GET /api/applications/A13
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application":{"id":"A13","applicantId":"u-studentb","campaignId":"sab-2026","positionId":"p-events","status":"submitted",...}}
```

### 01 Missing token

```sh
curl -i http://localhost:3001/api/applications -X POST -F campaignId=sab-2026
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error":{"code":"UNAUTHENTICATED","message":"Sign in first."}}
```

### 02 Executive cannot submit

```sh
curl -i http://localhost:3001/api/applications -X POST -H "Authorization: Bearer {{token:exec}}" -F campaignId=sab-2026
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error":{"code":"FORBIDDEN","message":"Your role may not do this."}}
```

### 03 Wrong request media type

```http
POST /api/applications
Authorization: Bearer {{token:studentA}}
Content-Type: application/json

{}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error":{"code":"VALIDATION_ERROR","message":"Send a valid multipart form.","fields":{}}}
```

### 04 Wrong CV format

```sh
curl -i http://localhost:3001/api/applications -X POST \
  -H "Authorization: Bearer {{token:studentA}}" \
  -F campaignId=sab-2026 -F positionId=p-events \
  -F email=studenta@clubflow.test -F "phone=0901 234 501" \
  -F "statement=I want to help organize club events." \
  -F 'windowIds=["w-0900","w-0920","w-0940"]' \
  -F "cv=@{{file:cv.txt:1KB}};type=text/plain"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error":{"code":"VALIDATION_ERROR","message":"Some fields are not valid.","fields":{"cv":"Upload a PDF file."}}}
```

### 05 CV exceeds 5 MB

```sh
curl -i http://localhost:3001/api/applications -X POST \
  -H "Authorization: Bearer {{token:studentA}}" \
  -F campaignId=sab-2026 -F positionId=p-events \
  -F email=studenta@clubflow.test -F "phone=0901 234 501" \
  -F "statement=I want to help organize club events." \
  -F 'windowIds=["w-0900","w-0920","w-0940"]' \
  -F "cv=@{{file:cv.pdf:6MB}};type=application/pdf"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error":{"code":"VALIDATION_ERROR","message":"Some fields are not valid.","fields":{"cv":"The CV must be at most 5 MB."}}}
```

### 05b A CV of 5 MB plus one byte is still a field-level 400

```sh
curl -i http://localhost:3001/api/applications -X POST \
  -H "Authorization: Bearer {{token:studentA}}" \
  -F campaignId=sab-2026 -F positionId=p-events \
  -F email=studenta@clubflow.test -F "phone=0901 234 501" \
  -F "statement=I want to help organize club events." \
  -F 'windowIds=["w-0900","w-0920","w-0940"]' \
  -F "cv=@{{file:cv.pdf:5242881B}};type=application/pdf"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error":{"code":"VALIDATION_ERROR","message":"Some fields are not valid.","fields":{"cv":"The CV must be at most 5 MB."}}}
```

### 06 Statement exceeds 300 words

```sh
curl -i http://localhost:3001/api/applications -X POST \
  -H "Authorization: Bearer {{token:studentA}}" \
  -F campaignId=sab-2026 -F positionId=p-events \
  -F email=studenta@clubflow.test -F "phone=0901 234 501" \
  -F "statement=word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word" \
  -F 'windowIds=["w-0900","w-0920","w-0940"]' \
  -F "cv=@{{file:cv.pdf:200KB}};type=application/pdf"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error":{"code":"VALIDATION_ERROR","message":"Some fields are not valid.","fields":{"statement":"The statement must be at most 300 words."}}}
```

### 07 Fewer than three windows

```sh
curl -i http://localhost:3001/api/applications -X POST \
  -H "Authorization: Bearer {{token:studentA}}" \
  -F campaignId=sab-2026 -F positionId=p-events \
  -F email=studenta@clubflow.test -F "phone=0901 234 501" \
  -F "statement=I want to help organize club events." \
  -F 'windowIds=["w-0900","w-0920"]' \
  -F "cv=@{{file:cv.pdf:200KB}};type=application/pdf"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error":{"code":"VALIDATION_ERROR","message":"Some fields are not valid.","fields":{"windowIds":"Choose at least three distinct interview windows."}}}
```

### 08 Repeated window ID

```sh
curl -i http://localhost:3001/api/applications -X POST \
  -H "Authorization: Bearer {{token:studentA}}" \
  -F campaignId=sab-2026 -F positionId=p-events \
  -F email=studenta@clubflow.test -F "phone=0901 234 501" \
  -F "statement=I want to help organize club events." \
  -F 'windowIds=["w-0900","w-0920","w-0900"]' \
  -F "cv=@{{file:cv.pdf:200KB}};type=application/pdf"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error":{"code":"VALIDATION_ERROR","message":"Some fields are not valid.","fields":{"windowIds":"Choose at least three distinct interview windows."}}}
```

### 09 Unknown window ID

```sh
curl -i http://localhost:3001/api/applications -X POST \
  -H "Authorization: Bearer {{token:studentA}}" \
  -F campaignId=sab-2026 -F positionId=p-events \
  -F email=studenta@clubflow.test -F "phone=0901 234 501" \
  -F "statement=I want to help organize club events." \
  -F 'windowIds=["w-0900","w-0920","w-missing"]' \
  -F "cv=@{{file:cv.pdf:200KB}};type=application/pdf"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error":{"code":"VALIDATION_ERROR","message":"Some fields are not valid.","fields":{"windowIds":"Choose only interview windows offered by this campaign."}}}
```

### 10 Duplicate Content application leaves A01 unchanged

```sh
curl -i http://localhost:3001/api/applications -X POST \
  -H "Authorization: Bearer {{token:studentA}}" \
  -F campaignId=sab-2026 -F positionId=p-content \
  -F email=studenta@clubflow.test -F "phone=0901 234 501" \
  -F "statement=I want to help organize club events." \
  -F 'windowIds=["w-0900","w-0920","w-0940"]' \
  -F "cv=@{{file:cv.pdf:200KB}};type=application/pdf"
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error":{"code":"CONFLICT","message":"You already applied for this position (A01)."}}
```

### 11 Create a new application at the 5 MB boundary

```sh
curl -i http://localhost:3001/api/applications -X POST \
  -H "Authorization: Bearer {{token:studentA}}" \
  -F campaignId=sab-2026 -F positionId=p-events \
  -F email=studenta@clubflow.test -F "phone=0901 234 501" \
  -F "statement=I want to help organize club events." \
  -F 'windowIds=["w-0900","w-0920","w-0940"]' \
  -F "cv=@{{file:cv.pdf:5MB}};type=application/pdf"
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"application":{"id":"…","campaignId":"sab-2026","applicantId":"u-studenta","positionId":"p-events","submittedAt":"…","status":"submitted","email":"studenta@clubflow.test","phone":"0901 234 501","statement":"I want to help organize club events.","windowIds":["w-0900","w-0920","w-0940"],"cv":{"fileName":"cv.pdf","sizeBytes":5242880}}}
```

### 12 Retrying the accepted position must not create another application

```sh
curl -i http://localhost:3001/api/applications -X POST \
  -H "Authorization: Bearer {{token:studentA}}" \
  -F campaignId=sab-2026 -F positionId=p-events \
  -F email=studenta@clubflow.test -F "phone=0901 234 501" \
  -F "statement=I want to help organize club events." \
  -F 'windowIds=["w-0900","w-0920","w-0940"]' \
  -F "cv=@{{file:cv.pdf:200KB}};type=application/pdf"
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error":{"code":"CONFLICT","message":"You already applied for this position (A14)."}}
```

### 13 Own list after submission includes A01 and A02

```http
GET /api/applications
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"applications":[{"id":"A01","campaignId":"sab-2026","applicantId":"u-studenta","positionId":"p-content","submittedAt":"2026-10-02T14:05:00+07:00","status":"shortlisted","campaign":{"id":"sab-2026","name":"SAB Recruitment 2026"},"position":{"id":"p-content","title":"Content Team Specialist"},"interview":null,"result":null},{"id":"A02","campaignId":"sab-2026","applicantId":"u-studenta","positionId":"p-comms","submittedAt":"2026-10-02T14:22:00+07:00","status":"shortlisted","campaign":{"id":"sab-2026","name":"SAB Recruitment 2026"},"position":{"id":"p-comms","title":"Communications Officer"},"interview":null,"result":null},{"id":"…","campaignId":"sab-2026","applicantId":"u-studenta","positionId":"p-events","submittedAt":"…","status":"submitted","campaign":{"id":"sab-2026","name":"SAB Recruitment 2026"},"position":{"id":"p-events","title":"Event Operations Coordinator"},"interview":null,"result":null}]}
```

### 14 Own A01 detail

```http
GET /api/applications/A01
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application":{"id":"A01","campaignId":"sab-2026","applicantId":"u-studenta","positionId":"p-content","submittedAt":"2026-10-02T14:05:00+07:00","status":"shortlisted","campaign":{"id":"sab-2026","name":"SAB Recruitment 2026"},"position":{"id":"p-content","title":"Content Team Specialist"},"email":"studenta@clubflow.test","phone":"0901 234 501","statement":"I write the weekly newsletter of my faculty and want to tell SAB’s event stories on its channels.","windowIds":["w-0900","w-0920","w-0940","w-1000","w-1020","w-1040"],"cv":{"fileName":"NguyễnHoàiAn_CV.pdf","sizeBytes":695},"applicant":{"name":"Nguyễn Hoài An","studentId":"24127301","faculty":"Information Technology"},"rejectionReason":null,"interview":null,"result":null}}
```

### 15 Other applicant detail is forbidden

```http
GET /api/applications/A03
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error":{"code":"FORBIDDEN","message":"You may not access this resource."}}
```

### 16 Unknown application returns 404

```http
GET /api/applications/A-missing
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error":{"code":"NOT_FOUND","message":"The resource was not found."}}
```

### 17 Owner reads protected CV bytes

```http
GET /api/applications/A01/cv
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/pdf
Content-Disposition: inline; filename="cv.pdf"
Cache-Control: private, no-store
```

### 18 Direct PDF URL without a token is denied

```http
GET /api/applications/A01/cv
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error":{"code":"UNAUTHENTICATED","message":"Sign in first."}}
```

### 19 Qualification is not a confirmed assignment

```http
GET /api/applications/A01/cv
Authorization: Bearer {{token:int-content}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error":{"code":"FORBIDDEN","message":"You may not access this resource."}}
```

### 20 Combined filter descending sort and pagination

```http
GET /api/applications?campaignId=sab-2026&positionId=p-content&status=shortlisted&sortOrder=desc&pageSize=1
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"applications":[{"id":"A07","campaignId":"sab-2026","applicantId":"u-s-linh","positionId":"p-content","submittedAt":"2026-10-06T08:15:00+07:00","status":"shortlisted","campaign":{"id":"sab-2026","name":"SAB Recruitment 2026"},"position":{"id":"p-content","title":"Content Team Specialist"},"applicant":{"name":"Vũ Mai Linh","studentId":"25127033","faculty":"Information Technology"},"email":"linh.vumai@univ.edu.vn","phone":"0901 234 506","interview":null,"result":null}],"pagination":{"page":1,"pageSize":1,"totalItems":3,"totalPages":3}}
```

### 20b Unsupported sort field

```http
GET /api/applications?campaignId=sab-2026&sortBy=unknown
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error":{"code":"VALIDATION_ERROR","message":"Some fields are not valid.","fields":{"sortBy":"Choose a supported sort field."}}}
```

### 20c Unsupported sort direction

```http
GET /api/applications?campaignId=sab-2026&sortOrder=sideways
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error":{"code":"VALIDATION_ERROR","message":"Some fields are not valid.","fields":{"sortOrder":"Choose asc or desc."}}}
```

### 21 Campaign statistics before review

```http
GET /api/applications/statistics?campaignId=sab-2026
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"totalApplications":14,"totalApplicants":12,"byStatus":{"submitted":3,"shortlisted":8,"rejected":3}}
```

### 22 Filtered CSV excludes pagination and notes

```http
GET /api/applications/export.csv?campaignId=sab-2026&positionId=p-content&status=shortlisted
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: text/csv; charset=utf-8
Content-Disposition: attachment; filename="clubflow-applications.csv"
Cache-Control: private, no-store
```

### 23 Save note on A01 only

```http
PATCH /api/applications/A01/note
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"note":"Follow up on portfolio examples at interview."}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application":{"id":"A01","note":"Follow up on portfolio examples at interview."}}
```

### 24 A02 note and status unchanged

```http
GET /api/applications/A02
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application":{"id":"A02","campaignId":"sab-2026","applicantId":"u-studenta","positionId":"p-comms","submittedAt":"2026-10-02T14:22:00+07:00","status":"shortlisted","campaign":{"id":"sab-2026","name":"SAB Recruitment 2026"},"position":{"id":"p-comms","title":"Communications Officer"},"email":"studenta@clubflow.test","phone":"0901 234 501","statement":"I answer messages for my faculty’s student union page and would like to handle SAB’s announcements and partners.","windowIds":["w-0900","w-0920","w-0940","w-1000","w-1020","w-1040"],"cv":{"fileName":"NguyễnHoàiAn_CV.pdf","sizeBytes":695},"applicant":{"name":"Nguyễn Hoài An","studentId":"24127301","faculty":"Information Technology"},"rejectionReason":null,"note":"","reviewLocked":false,"interview":null,"result":null}}
```

### 25 Applicant A01 detail never exposes the private note

```http
GET /api/applications/A01
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application":{"id":"A01","campaignId":"sab-2026","applicantId":"u-studenta","positionId":"p-content","submittedAt":"2026-10-02T14:05:00+07:00","status":"shortlisted","campaign":{"id":"sab-2026","name":"SAB Recruitment 2026"},"position":{"id":"p-content","title":"Content Team Specialist"},"email":"studenta@clubflow.test","phone":"0901 234 501","statement":"I write the weekly newsletter of my faculty and want to tell SAB’s event stories on its channels.","windowIds":["w-0900","w-0920","w-0940","w-1000","w-1020","w-1040"],"cv":{"fileName":"NguyễnHoàiAn_CV.pdf","sizeBytes":695},"applicant":{"name":"Nguyễn Hoài An","studentId":"24127301","faculty":"Information Technology"},"rejectionReason":null,"interview":null,"result":null}}
```

### 26 Shortlist A12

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

### 27 Reject A14 with an optional public reason

```http
PATCH /api/applications/A14/screening
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"status":"rejected","rejectionReason":"We need more event coordination experience."}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application":{"id":"A14","status":"rejected","rejectionReason":"We need more event coordination experience."}}
```

### 28 Statistics after both review decisions

```http
GET /api/applications/statistics?campaignId=sab-2026
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"totalApplications":14,"totalApplicants":12,"byStatus":{"submitted":1,"shortlisted":9,"rejected":4}}
```

### 29 Clear test note without changing screening

```http
PATCH /api/applications/A01/note
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"note":""}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application":{"id":"A01","note":""}}
```

### 30 Applicant sees public rejection reason on its own A14

```http
GET /api/applications/A14
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application":{"id":"A14","campaignId":"sab-2026","applicantId":"u-studenta","positionId":"p-events","submittedAt":"2026-10-20T10:00:00+07:00","status":"rejected","campaign":{"id":"sab-2026","name":"SAB Recruitment 2026"},"position":{"id":"p-events","title":"Event Operations Coordinator"},"email":"studenta@clubflow.test","phone":"0901 234 501","statement":"I want to help organize club events.","windowIds":["w-0900","w-0920","w-0940"],"cv":{"fileName":"cv.pdf","sizeBytes":5242880},"applicant":{"name":"Nguyễn Hoài An","studentId":"24127301","faculty":"Information Technology"},"rejectionReason":"We need more event coordination experience.","interview":null,"result":null}}
```

### 31 Review seeded studentB A13 independently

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

### 32 Final statistics for the PA4 schedule handoff

```http
GET /api/applications/statistics?campaignId=sab-2026
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"totalApplications":14,"totalApplicants":12,"byStatus":{"submitted":0,"shortlisted":9,"rejected":5}}
```

### 33 Restore A01 seed note after the clear-note check

```http
PATCH /api/applications/A01/note
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"note":"Check portfolio examples at interview."}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application":{"id":"A01","note":"Check portfolio examples at interview."}}
```

## Phase-dependent checks

These cases need their stated state/mode and are not executable in the normal
04 traversal. They must not close intake or confirm a schedule before the
normal submission/review sequence.

| State | Request / expected result |
|---|---|
| Fresh original seed, intake closed through 02 before any new p-events submission | Send the same valid multipart submission: 409 CONFLICT, message "This campaign is not accepting applications."; no record created and entered form values retained |
| Confirmed schedule from 05 | GET A01/CV with int-content: 200 PDF; int-comms reading A01/CV: 403. Verify actual row assignment, not position qualification |
| Confirmed schedule | Repeat note/screening writes: 409, no mutation; authorized detail remains readable and includes canonical time/room |
| Published results from 07 | Student A detail: A01.result pass, A02.result fail; before Publish both remain null. No note/assessment appears |
| normal -> error -> normal | Matched routes return 500 SERVER_ERROR except sign-in; Retry reloads without a page reload |
| empty / slow | Lists are [], stats/pagination counts 0 and CSV header-only; single detail/CV remains authorized; slow waits about 2 s |
| PDF/CSV transport | Check content bytes, type, Content-Disposition and private/no-store headers independently; body-less examples assert status only |

For the closed-intake check, reject duplicates first as specified: A01/A02 still
return the duplicate conflict, not a newly created record. Do not use them to
claim that the nonduplicate closed-intake error was exercised.

## Changes

- 2026-11-21: added the S1-A submission-only draft with one multipart endpoint, field/error definitions, seed-aware examples and explicit pending integration decisions. No frontend currently calls it; it has not been registered in the shared endpoint table or implemented by the mock.

- 2026-11-21: S1-B added read-only list/detail/protected CV drafts, B01-B18 and prepared cases, state/privacy rules and D7-D10; preserved S1-A POST validation/examples and D1-D6. Updated scope/endpoint summary and historical duplicate-reference text to match the added read draft; no runtime or shared-file changes.

- 2026-11-21: reconciled D1-D10 against actual local/remote-main evidence; selected owned-list duplicate lookup instead of requiring Location, scoped D4 resolution to current examples, documented the 403/404 policy conflict and exact shared-table checkpoint blocker. Existing 40 example pairs and POST validations remain unchanged.

- 2026-11-21: S1-C extends Executive list/detail by role and adds statistics/export/note/screening. Added C01-C34 after E/B examples; B08 now tests Interviewer denial and B17 includes the Executive-only note. POST and applicant privacy remain unchanged. Query/text/transition/CSV choices and A13 sequence fixture are PROVISIONAL; eight endpoints await Minh registration.

- 2026-11-21: finalized Son-owned design; adopted README 403 wrong role/user and 404 missing resources in B04/B11/B15/B16; corrected checkpoint snapshots. No shared-file or runtime change.

- 2026-11-21: prep reconciliation with 047a999 adopts Son-owned null-gated interview/result GET projections; canonical mappings remain pending. Draft publication follows explicit user instruction, with shared registration required before final acceptance.

- 2026-11-24: formalize S1 after PR #26 review; keep the existing wire schemas and
  validation rules, reconcile reviewed auth/campaign/setup/schedule/results
  interfaces, reduce 74 executable pairs to 30 while preserving the 05 input
  state, and register only the eight Applications endpoints.
- 2026-11-24: use /api/applications/export.csv as explicitly requested for S1;
  replace the prep /export path without an alias. No frontend consumer exists
  in the current baseline.
- 2026-12-03 (#104): rebase example prerequisites on fresh PA4 seed with studentB/A13; intended new Student A fixture A14, updated population/status totals and separate A13 rejection. A14 remains unverified allocator behavior; added fresh-seed assertions and documented the old mock/full-traversal incompatibility.
- 2026-12-03 (#104): explicitly reject unsupported sortBy/sortOrder with 400 and named fields; added negative examples without changing endpoint signatures.
- 2026-12-03 (#104): use checker-generated 200KB fixtures for valid small upload parts; retain exact 5MB acceptance/6MB refusal and add 5MB+1 byte 400. Document unresolved 413 transport policy instead of inventing a shared error code.
- 2026-12-03 (#104): distinguish PA4 config.appToday from PA3 mock clock, update stale auth-profile prerequisite, overwrite/clear/restore A01 seed note, flag the unresolved seed PDF metadata/byte-size mismatch, and document Minh's PDF/CSV strict-checker limitation plus separate transport checks.

- 2026-12-03 (#104, P5): apply Minh's oversized-CV decision: 400 fields.cv, including 5 MB + 1 byte; remove the pending 413 blocker. Seed CV examples remain unchanged because the published seed still copies a.cv.sizeBytes rather than the actual PDF length.

- 2026-12-04 (#104/#106, P8-P9): supersede the earlier duplicate-message decision: include the existing application ID in error.message, including A01 in example 10 and intended A14 in example 12, to meet rubric R3. Preserve HTTP 409 CONFLICT and the common error shape.
- 2026-12-04 (#104, P8-P9): after merged seed fix #152, set all seeded A01/A02 CV sizeBytes examples to the actual 695 bytes. Keep real upload sizes, oversized-CV 400 fields.cv, body-less PDF/CSV examples and separate transport/checker limitations unchanged.

- 2026-12-05: removed the `.pdf` file-name requirement for `cv`. Why: PA#4 rubric S5 requires a real PDF named `../../index.js` to be stored under a server-made name; the old limit answered 400. Decision: https://github.com/NguyenTienMinh2510/clubflow/issues/109#issuecomment-7431134522
- 2026-12-06: `cv` no longer requires a declared part type of `application/pdf`; it is now judged only by being nonempty, starting with `%PDF-` and at most 5,242,880 bytes. Why: PA#4 rubric S5 says the server checks that the file starts with `%PDF-`, not its name or its declared type, and a `curl` upload of a real PDF carries `application/octet-stream`. Decision: https://github.com/NguyenTienMinh2510/clubflow/issues/109#issuecomment-7441795101
