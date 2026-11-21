# Applications

## Status and scope

Publication: user-authorized draft prep on prep/24-son-s1-s2 for issue #24. This is not a registered contract baseline and must not be merged as finalized API work before Minh synchronizes the common table. README ownership is unchanged.

S1-A/B/C contract finalized for handoff, 2026-11-21. Owner: Nguyễn Trường Sơn (24127233).

The preserved S1-A portion specifies C5 submission and its CV upload. The S1-B/C extensions add reads and Executive review; Son-owned wire design is ready for handoff with explicit integration dependencies. It is not an implemented API. The endpoint is not yet in `docs/api/README.md`, and the mock currently serves auth only. Minh must register the reviewed endpoint before runtime contract checks. The reconciliation table classifies D1-D10; provisional choices are not approved cross-owner agreements.

Sources: `01-auth.md`, `README.md`, `FRONTEND.md` → Product owner decisions (application form, availability, CV access and closing time), business description v1.1 §§3.2 and 5.2 (BR-05/BR-14), and the PA#3 rubric C5. The confirmed rules are one application per applicant/campaign/position, PDF at most 5 MB, required statement at most 300 words, and at least three distinct offered windows. The wire format and validation details below are this draft's implementation choices.

## Endpoint summary

| Method | Path | Roles | Purpose |
|---|---|---|---|
| `POST` | `/api/applications` | applicant | Submit one application with its CV in a single multipart request |
| `GET` | `/api/applications` | applicant, executive | Own list or managed review list by role |
| `GET` | `/api/applications/:id` | applicant, executive | Authorized safe detail (S1-B) |
| `GET` | `/api/applications/:id/cv` | applicant, executive, assigned interviewer | Protected CV bytes; interviewer depends on Confirmed assignment (S1-B) |
| `GET` | `/api/applications/statistics` | executive | Filtered application/applicant counts |
| `GET` | `/api/applications/export` | executive | Filtered CSV |
| `PATCH` | `/api/applications/:id/note` | executive | Private note |
| `PATCH` | `/api/applications/:id/screening` | executive | Shortlist/Reject |

No separate upload endpoint: the application and CV belong to one submission, so one request avoids orphan uploads and an extra upload identifier. No file-storage service, npm dependency or PDF parser is required for the PA#3 mock; the rubric permits it to ignore uploaded file storage. Receiving multipart and validating the file still need implementation in S3; the current mock's `readJson()` cannot parse this request.

## POST /api/applications

### Authorization and headers

- Requires `Authorization: Bearer <token>` identifying an `applicant` through the existing auth contract.
- Missing, unknown or invalid token: `401 UNAUTHENTICATED`.
- A signed-in Executive or Interviewer: `403 FORBIDDEN`.
- Derive the applicant from the token. A request must never select another applicant or submit on their behalf.
- Request media type: `multipart/form-data; boundary=...`. The browser or curl sets the boundary; do not manually set the header when using `FormData`.
- Response media type: `application/json`.
- No path parameters. No query parameters are defined.

### Multipart fields

Each listed field occurs once. Repeated occurrences are `400` with that field's name; exactly one CV file is accepted. All fields are required for a new application.

| Field | Multipart type | Required | Validation and meaning |
|---|---|---|---|
| `campaignId` | text/string | yes | Non-empty identifier of the campaign; missing/blank is `400`, unknown is `404` |
| `positionId` | text/string | yes | Non-empty identifier of a position in that campaign; missing/blank is `400`, unknown or belonging to another campaign is `404` |
| `email` | text/string | yes | Trim surrounding whitespace; a non-empty e-mail matching `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`; no DNS or school-domain verification |
| `phone` | text/string | yes | Non-empty after trimming; preserve internal spaces and any international prefix; no invented digit-count or country restriction |
| `statement` | text/string | yes | Non-empty after trimming; at most 300 words using the rule below |
| `windowIds` | text containing a JSON array of strings | yes | Parse JSON once; at least three items, all distinct, non-empty strings and all offered by the requested campaign |
| `cv` | one file part | yes | A non-empty PDF, file-part media type `application/pdf`, case-insensitive `.pdf` filename and `%PDF-` leading bytes; file size at most 5,242,880 bytes |

`windowIds` is a single field such as `["w-0900","w-0920","w-0940"]`, not repeated `windowIds` fields. Do not accept malformed JSON, a scalar/object, non-string items, unknown IDs or duplicates; do not silently remove duplicate IDs. Membership is checked against the campaign's offered window IDs, not the interviewer's availability. Choosing windows does not reserve a room, assign an interviewer or guarantee a scheduled slot. The API for obtaining those windows belongs to Anh and is pending (D3).

For this draft, 5 MB means `5 * 1024 * 1024` bytes, consistent with `contract-check.mjs`'s generated-file units. Exactly that size is accepted. Filename, MIME and leading-byte checks are lightweight identification, not full PDF validation; the tool's generated PDF begins with `%PDF-` and is compatible. No minimum CV size is imposed beyond being a non-empty file identifiable as PDF.

### Applicant information and server-owned fields

The server obtains `applicantId`, full name, `studentId` and `faculty` from the authenticated account. Do not require the client to send these identity fields, a role, an application ID, a submission time or a screening status. Ignore unlisted fields; they must never override identity, ownership or server-owned state.

The C5 screen must prefill all five profile values. Full name, student ID and faculty are read-only; e-mail and phone are editable. `email` and `phone` above are the contact values for this application and do not edit the account profile.

The seed account has `studentId`, `faculty` and `phone`, but the current auth response has only `id`, `name`, `email` and `role`. A server-side account lookup can create the application without accepting identity from the client; the UI still needs an agreed profile API before it can prefill C5. D1 belongs to Minh. This file neither expands auth nor defines a new profile endpoint.

### Statement word count

Trim leading/trailing whitespace. An empty result is missing input. Otherwise split on one or more whitespace characters (`/\s+/u`); the number of resulting tokens is the word count. Spaces, tabs and newlines separate words; punctuation, apostrophes and hyphens within a token do not create more words.

Exactly 300 words is valid; 301 is invalid. There is no additional minimum word count. Store the trimmed statement with its internal whitespace intact. For example, `I write.\nI help.` has four words.

### Submission rules and proposed evaluation order

The following order makes the examples deterministic. Duplicate-versus-closed precedence is the selected Son-owned choice D6.

1. Authenticate and check the applicant role before reading/validating the form (except the mock's existing `error` mode, which overrides matched routes with `500`).
2. Parse multipart. Wrong media type or an unparseable boundary/body is `400 VALIDATION_ERROR` with `fields: {}` and a readable general message.
3. Check the required identifier fields, then resolve the campaign and the position within it. Invalid/missing identifier fields are `400`; unknown resources are `404`.
4. Validate the remaining fields. Collect all invalid form fields into `error.fields`; make no application changes on failure.
5. Check the unique key `(authenticated applicantId, campaignId, positionId)`. An existing application, including a Rejected one, yields `409 CONFLICT` without changing that application's CV, statement, contact values, availability, status or timestamps. Do not create a second record. Concurrent/double submissions must not create two records.
6. For a new application, require the campaign to accept applications: it is published, the server's agreed time is at or after opening and strictly before closing, it has not closed early, and the schedule has not been confirmed. Otherwise `409 CONFLICT`. Vietnam time is used. Closing an existing campaign or changing its lifecycle belongs to Anh/Minh; no setup endpoint is assumed here.
7. Create one record with a server-generated opaque ID, server submission time and `status: "submitted"` (display label: Pending Review). Return `201` only once the submission has been accepted. A new application for a different position is allowed; no limit of two positions or rejection based on the position's quota is introduced.

The time source for the future mock is proposed to reuse `mock/data/clock.json`, rather than the host date, so the existing demo remains open; confirm with Anh (D3). The current mock loads that file but has no submission-time/lifecycle checks yet.

### Success response

`201 Created` with one `application` object:

| Field | Type | Meaning |
|---|---|---|
| `application.id` | string | Server-generated opaque ID; clients must not infer the next ID |
| `application.campaignId`, `application.positionId` | string | Requested campaign and position |
| `application.applicantId` | string | Owner from the token |
| `application.submittedAt` | string | Server-generated ISO 8601 timestamp with timezone |
| `application.status` | string | `submitted` for a new application |
| `application.email`, `application.phone` | string | Trimmed contact values submitted for this application |
| `application.statement` | string | Trimmed statement |
| `application.windowIds` | array of strings | The accepted distinct window IDs, in request order |
| `application.cv.fileName` | string | CV filename |
| `application.cv.sizeBytes` | integer | Uploaded file-part size, excluding multipart headers/boundaries |

No password, internal note, unpublished final result, assessment or draft interview assignment is returned. A later CV-reading endpoint is outside S1-A; do not invent or call one from this response.

### Errors and frontend handling

All error JSON retains the shared `{ "error": { "code", "message", "fields"? } }` structure. `fields` appears only on `400`; the names are `campaignId`, `positionId`, `email`, `phone`, `statement`, `windowIds` and `cv` as appropriate.

| Status | Code | Condition | Response and handling |
|---|---|---|---|
| `400` | `VALIDATION_ERROR` | Missing, repeated or invalid form field; missing/incorrect/oversized CV; blank or >300-word statement; invalid availability | `error.message` plus `error.fields` with one message per invalid field; malformed multipart/media type uses an empty map |
| `401` | `UNAUTHENTICATED` | Missing/invalid token | `error.code` and `error.message` only; return to sign-in according to the shared auth flow |
| `403` | `FORBIDDEN` | Valid token for Executive or Interviewer | `error.code` and `error.message` only; do not submit on behalf of another user |
| `404` | `NOT_FOUND` | Campaign or position in that campaign does not exist | `error.code` and `error.message` only; keep entered data |
| `409` | `CONFLICT` | Duplicate application | `error.code` and `error.message` only; no mutation; use the PROVISIONAL owned-list lookup in D2 to find the existing ID |
| `409` | `CONFLICT` | Campaign not accepting applications, including closed/confirmed | `error.code` and `error.message` only; explain that applications cannot be accepted and keep entered data |
| `500` | `SERVER_ERROR` | Unexpected upload read/processing or server failure | `error.code` and `error.message` only; show a retryable problem; never report upload success or leave a partial application for a failed operation |

Example messages for CV validation: `Attach a PDF CV.`, `Upload a PDF file.`, `The CV must be at most 5 MB.`. For an upload processing failure use the existing `SERVER_ERROR`, not a new error code or `fields` on `500`. A truncated/malformed client multipart body is a `400`, whereas an unexpected server-side processing failure is a `500`.

On an HTTP error preserve form values and the selected File in client state while the screen remains mounted. Validate PDF/size/word count before sending and prevent double submit while a request is outstanding. A network failure has no HTTP error response; the existing API helper reports `status: 0`, `NETWORK_ERROR`. Keep the form for retry. If the response was lost after acceptance, retry may produce the duplicate `409`; do not assume the first request was definitely not accepted. A page reload cannot restore a browser-selected local file automatically.

## Duplicate navigation selected for this draft

Selected Son-owned design (finalization, 2026-11-21): retain the common 409 error JSON and use the existing owned-list resource to locate the old application. After a submission returns 409, load GET /api/applications as the authenticated applicant and match the submitted campaignId + positionId. If exactly one row matches, use its id to read GET /api/applications/:id and open the approved UI route. If no row matches, keep the form and show the original conflict message (for example intake closed). If the lookup fails, keep entered values and offer retry; do not infer that no application exists. The unique-key invariant means multiple matches are a server inconsistency, not permission to pick another applicant's record.

This needs no additional endpoint, error field, header exposure or parser for a human-readable message. Applicant reads remain unpaginated/owner-only; any future pagination change must preserve this lookup's completeness. Application detail authorization applies on every direct request. The UI route itself remains Minh-owned.

The earlier Location header was a proposal, never an approved decision. It is now an optional alternative requiring Minh's shared mock/helper changes, not a prerequisite for this draft. No Location header is expected by the submission examples. This choice does not assert Minh's approval; D2 records it as RESOLVED (Son design).

## Example execution plan

The `sh`/`http` pairs in E01–E22 are intended for the future S3 implementation, not the current auth-only mock. They parse with the lecturer's existing tool. No server was run to produce these answers. Request JSON contains concrete values; only server-generated response values use the allowed quoted `"…"` wildcard.

Shared preconditions for the normal-mode sequence:

- Minh registers the POST endpoint in `docs/api/README.md`; `01-auth.md` and the existing Demo accounts table provide `studentA`, `exec` and `int-content` token substitution.
- The submission route has been implemented in S3. The seed `sab-2026` campaign remains open under the agreed demo clock and retains `p-events`, `p-content`, `p-comms` and the listed windows. No campaign/setup endpoint is called by these examples.
- `studentA` owns A01 for Content and A02 for Communications, but has no Event Operations application. These two existing records must remain unchanged.
- E01–E20 do not mutate state and can each run independently with the shared seed and preconditions. E21 creates the only new application, for `p-events`. E22 depends on E21, or an equivalent existing Event Operations application.
- `curl` blocks use the checker/Git Bash syntax, including token/file placeholders and backslash continuation; they are not PowerShell scripts to paste unchanged. The checker generates files in memory, so no CV fixture file needs adding. It sets the multipart boundary itself.

Do not rerun this sequence on an already-mutated mock: E21 would return `409`. The successful example deliberately does not change A01/A02 or depend on an invented fresh applicant account. It proves another distinct-position submission with the current seed; a fresh Content-then-Communications UI scenario still needs D4.

Prepared-state scenarios P1–P3 are intentionally written in `text`/`json` blocks so they are not sent during the normal-mode sequence. They need separate setup or a changed mock mode. No undeclared close/reset/failure-injection endpoint is introduced.

### E01 Missing token

```sh
curl -i http://localhost:3001/api/applications -X POST -F campaignId=sab-2026
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error":{"code":"UNAUTHENTICATED","message":"Sign in first."}}
```

### E02 Invalid token

```sh
curl -i http://localhost:3001/api/applications -X POST -H "Authorization: Bearer invalid-token" -F campaignId=sab-2026
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error":{"code":"UNAUTHENTICATED","message":"Sign in first."}}
```

### E03 Executive cannot submit

```sh
curl -i http://localhost:3001/api/applications -X POST -H "Authorization: Bearer {{token:exec}}" -F campaignId=sab-2026
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error":{"code":"FORBIDDEN","message":"Your role may not do this."}}
```

### E04 Interviewer cannot submit

```sh
curl -i http://localhost:3001/api/applications -X POST -H "Authorization: Bearer {{token:int-content}}" -F campaignId=sab-2026
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error":{"code":"FORBIDDEN","message":"Your role may not do this."}}
```

### E05 Wrong request media type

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

### E06 Missing CV

```sh
curl -i http://localhost:3001/api/applications -X POST \
  -H "Authorization: Bearer {{token:studentA}}" \
  -F campaignId=sab-2026 -F positionId=p-events \
  -F email=studenta@clubflow.test -F "phone=0901 234 501" \
  -F "statement=I want to help organize club events." \
  -F 'windowIds=["w-0900","w-0920","w-0940"]'
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error":{"code":"VALIDATION_ERROR","message":"Some fields are not valid.","fields":{"cv":"Attach a PDF CV."}}}
```

### E07 Wrong CV format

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

### E08 CV exceeds 5 MB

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

### E09 Missing statement

```sh
curl -i http://localhost:3001/api/applications -X POST \
  -H "Authorization: Bearer {{token:studentA}}" \
  -F campaignId=sab-2026 -F positionId=p-events \
  -F email=studenta@clubflow.test -F "phone=0901 234 501" \
  -F 'windowIds=["w-0900","w-0920","w-0940"]' \
  -F "cv=@{{file:cv.pdf:1KB}};type=application/pdf"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error":{"code":"VALIDATION_ERROR","message":"Some fields are not valid.","fields":{"statement":"Enter your motivation statement."}}}
```

### E10 Statement exceeds 300 words

The following statement is a literal sequence of 301 words; it needs no shell expansion.

```sh
curl -i http://localhost:3001/api/applications -X POST \
  -H "Authorization: Bearer {{token:studentA}}" \
  -F campaignId=sab-2026 -F positionId=p-events \
  -F email=studenta@clubflow.test -F "phone=0901 234 501" \
  -F "statement=word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word word" \
  -F 'windowIds=["w-0900","w-0920","w-0940"]' \
  -F "cv=@{{file:cv.pdf:1KB}};type=application/pdf"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error":{"code":"VALIDATION_ERROR","message":"Some fields are not valid.","fields":{"statement":"The statement must be at most 300 words."}}}
```

### E11 Fewer than three windows

```sh
curl -i http://localhost:3001/api/applications -X POST \
  -H "Authorization: Bearer {{token:studentA}}" \
  -F campaignId=sab-2026 -F positionId=p-events \
  -F email=studenta@clubflow.test -F "phone=0901 234 501" \
  -F "statement=I want to help organize club events." \
  -F 'windowIds=["w-0900","w-0920"]' \
  -F "cv=@{{file:cv.pdf:1KB}};type=application/pdf"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error":{"code":"VALIDATION_ERROR","message":"Some fields are not valid.","fields":{"windowIds":"Choose at least three distinct interview windows."}}}
```

### E12 Repeated window ID

```sh
curl -i http://localhost:3001/api/applications -X POST \
  -H "Authorization: Bearer {{token:studentA}}" \
  -F campaignId=sab-2026 -F positionId=p-events \
  -F email=studenta@clubflow.test -F "phone=0901 234 501" \
  -F "statement=I want to help organize club events." \
  -F 'windowIds=["w-0900","w-0920","w-0900"]' \
  -F "cv=@{{file:cv.pdf:1KB}};type=application/pdf"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error":{"code":"VALIDATION_ERROR","message":"Some fields are not valid.","fields":{"windowIds":"Choose at least three distinct interview windows."}}}
```

### E13 Unknown window ID

```sh
curl -i http://localhost:3001/api/applications -X POST \
  -H "Authorization: Bearer {{token:studentA}}" \
  -F campaignId=sab-2026 -F positionId=p-events \
  -F email=studenta@clubflow.test -F "phone=0901 234 501" \
  -F "statement=I want to help organize club events." \
  -F 'windowIds=["w-0900","w-0920","w-missing"]' \
  -F "cv=@{{file:cv.pdf:1KB}};type=application/pdf"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error":{"code":"VALIDATION_ERROR","message":"Some fields are not valid.","fields":{"windowIds":"Choose only interview windows offered by this campaign."}}}
```

### E14 Window field is not a JSON array

The outer multipart is valid; this field intentionally contains an invalid array representation.

```sh
curl -i http://localhost:3001/api/applications -X POST \
  -H "Authorization: Bearer {{token:studentA}}" \
  -F campaignId=sab-2026 -F positionId=p-events \
  -F email=studenta@clubflow.test -F "phone=0901 234 501" \
  -F "statement=I want to help organize club events." \
  -F windowIds=not-an-array \
  -F "cv=@{{file:cv.pdf:1KB}};type=application/pdf"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error":{"code":"VALIDATION_ERROR","message":"Some fields are not valid.","fields":{"windowIds":"Send windowIds as a JSON array of strings."}}}
```

### E15 Invalid contact values with per-field errors

```sh
curl -i http://localhost:3001/api/applications -X POST \
  -H "Authorization: Bearer {{token:studentA}}" \
  -F campaignId=sab-2026 -F positionId=p-events \
  -F email=not-an-email -F "phone= " \
  -F "statement=I want to help organize club events." \
  -F 'windowIds=["w-0900","w-0920","w-0940"]' \
  -F "cv=@{{file:cv.pdf:1KB}};type=application/pdf"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error":{"code":"VALIDATION_ERROR","message":"Some fields are not valid.","fields":{"email":"Enter a valid e-mail address.","phone":"Enter your phone number."}}}
```

### E16 Missing campaign and position identifiers

```sh
curl -i http://localhost:3001/api/applications -X POST \
  -H "Authorization: Bearer {{token:studentA}}" \
  -F email=studenta@clubflow.test -F "phone=0901 234 501" \
  -F "statement=I want to help organize club events." \
  -F 'windowIds=["w-0900","w-0920","w-0940"]' \
  -F "cv=@{{file:cv.pdf:1KB}};type=application/pdf"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error":{"code":"VALIDATION_ERROR","message":"Some fields are not valid.","fields":{"campaignId":"Choose a campaign.","positionId":"Choose a position."}}}
```

### E17 Unknown campaign

```sh
curl -i http://localhost:3001/api/applications -X POST \
  -H "Authorization: Bearer {{token:studentA}}" \
  -F campaignId=campaign-missing -F positionId=p-events \
  -F email=studenta@clubflow.test -F "phone=0901 234 501" \
  -F "statement=I want to help organize club events." \
  -F 'windowIds=["w-0900","w-0920","w-0940"]' \
  -F "cv=@{{file:cv.pdf:1KB}};type=application/pdf"
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error":{"code":"NOT_FOUND","message":"The campaign was not found."}}
```

### E18 Unknown position in the campaign

```sh
curl -i http://localhost:3001/api/applications -X POST \
  -H "Authorization: Bearer {{token:studentA}}" \
  -F campaignId=sab-2026 -F positionId=p-missing \
  -F email=studenta@clubflow.test -F "phone=0901 234 501" \
  -F "statement=I want to help organize club events." \
  -F 'windowIds=["w-0900","w-0920","w-0940"]' \
  -F "cv=@{{file:cv.pdf:1KB}};type=application/pdf"
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error":{"code":"NOT_FOUND","message":"The position was not found in this campaign."}}
```

### E19 Duplicate Content application leaves A01 unchanged

```sh
curl -i http://localhost:3001/api/applications -X POST \
  -H "Authorization: Bearer {{token:studentA}}" \
  -F campaignId=sab-2026 -F positionId=p-content \
  -F email=studenta@clubflow.test -F "phone=0901 234 501" \
  -F "statement=I want to help organize club events." \
  -F 'windowIds=["w-0900","w-0920","w-0940"]' \
  -F "cv=@{{file:cv.pdf:1KB}};type=application/pdf"
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error":{"code":"CONFLICT","message":"You already applied for this position."}}
```

### E20 Duplicate Communications application leaves A02 unchanged

```sh
curl -i http://localhost:3001/api/applications -X POST \
  -H "Authorization: Bearer {{token:studentA}}" \
  -F campaignId=sab-2026 -F positionId=p-comms \
  -F email=studenta@clubflow.test -F "phone=0901 234 501" \
  -F "statement=I want to help organize club events." \
  -F 'windowIds=["w-0900","w-0920","w-0940"]' \
  -F "cv=@{{file:cv.pdf:1KB}};type=application/pdf"
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error":{"code":"CONFLICT","message":"You already applied for this position."}}
```

### E21 Create a new application at the 5 MB boundary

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

### E22 Retrying the accepted position must not create another application

Requires E21 first. A01/A02 and the newly accepted application remain unchanged.

```sh
curl -i http://localhost:3001/api/applications -X POST \
  -H "Authorization: Bearer {{token:studentA}}" \
  -F campaignId=sab-2026 -F positionId=p-events \
  -F email=studenta@clubflow.test -F "phone=0901 234 501" \
  -F "statement=I want to help organize club events." \
  -F 'windowIds=["w-0900","w-0920","w-0940"]' \
  -F "cv=@{{file:cv.pdf:1KB}};type=application/pdf"
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error":{"code":"CONFLICT","message":"You already applied for this position."}}
```

### P1 Closed campaign requires separate preparation

After an approved Anh-owned lifecycle operation closes the campaign, use a valid new-position request such as E21 on a fresh seed where studentA has no `p-events` application. The expected answer is `409 CONFLICT`. Do not put a closed-campaign example in the normal run without that preparation; no close endpoint exists yet.

```text
Request: the multipart request in E21, after preparing a closed campaign and before creating its Event Operations application.
Expected: HTTP/1.1 409 Conflict
```

```json
{"error":{"code":"CONFLICT","message":"This campaign is not accepting applications."}}
```

### P2 Server error requires error mode after S3

Restart the future mock with `MOCK_MODE=error`, sign in through the existing auth flow and send E21's request. The error mode returns `500` for the matched submission route; it does not run the handler or create an application. This is a separate run, not another example in the normal sequence.

```text
Request: the multipart request in E21, with the submission route implemented and MOCK_MODE=error.
Expected: HTTP/1.1 500 Internal Server Error
```

```json
{"error":{"code":"SERVER_ERROR","message":"The server failed (MOCK_MODE=error)."}}
```

### P3 Unexpected upload processing failure

After S3, a controlled server-side read/processing failure during an otherwise valid E21 request must return the following shape, with no application created by that failed operation. Agree the test setup at mock implementation time. No magic filename, request flag or failure-injection endpoint is part of this contract. P2 exercises the UI's generic server error handling, not proof of upload-processing atomicity.

```text
Request: the multipart request in E21, with an unexpected server-side upload processing failure.
Expected: HTTP/1.1 500 Internal Server Error
```

```json
{"error":{"code":"SERVER_ERROR","message":"The submission could not be processed. Try again."}}
```

## S1-B read contracts draft

S1-B adds three read endpoints. This section is a proposal for review, not an implemented API. The S1-A POST fields, validation and E01-E22 requests/answers are unchanged. See the reconciliation table for D1-D10 statuses. No finalized schedule/results/assessment contract or CV binary fixture existed at the S1-B snapshot; the seed has CV metadata only.

| Method | Path | Roles in this draft | Purpose |
|---|---|---|---|
| `GET` | `/api/applications` | applicant | List the authenticated applicant's applications |
| `GET` | `/api/applications/:id` | applicant, executive | Read an authorized application's safe detail |
| `GET` | `/api/applications/:id/cv` | applicant, executive, conditionally interviewer | Read its PDF after resource authorization |

### Shared read rules and privacy

Send `Authorization: Bearer <token>`. Reads have no request body; applicant/detail/CV reads accept no query parameters. S1-C defines Executive collection queries. Unknown query parameters, including `applicantId`, `role`, `includeNotes` or publication overrides, are rejected with `400 VALIDATION_ERROR`, `message: "Query parameters are not supported."`, `fields: {}`. This prevents an owner-selector shortcut; the caller is always resolved from the token. The Executive list reuses GET /api/applications with the separately documented branch in S1-C; no parallel applicant-list endpoint is introduced. S1-C below now defines the Executive query branch; only Interviewer is denied list access by role.

For paths with :id, treat IDs as opaque. Authenticate and check endpoint role before lookup; validate query, resolve the resource and enforce user scope before serialization. Follow README: 401 for missing/invalid token; 403 FORBIDDEN for a disallowed role or existing resource outside caller scope; 404 NOT_FOUND for nonexistent resources or unavailable CV. Resource denial body is {"error":{"code":"FORBIDDEN","message":"You may not access this resource."}}; missing body is {"error":{"code":"NOT_FOUND","message":"The resource was not found."}}. Neither includes owner, filename, schedule or private data. This follows the shared convention instead of the previous masked-404 proposal; it does not promise indistinguishable existence responses. D7 is RESOLVED without a shared-file change.

Applicant access means exact equality between token user ID and the application's applicantId. Executive access means applications in the club/campaign the Executive manages (the current one-club seed), not arbitrary resources merely because a token says executive. No cross-club ACL schema is invented. Each read uses an explicit output allowlist; never spread a raw database record. Internal note is excluded from applicant/Interviewer projections, list/statistics/export and PDF responses. S1-C explicitly extends only the Executive detail with note and reviewLocked; B17 is updated accordingly. Interviewers cannot use the detail endpoint in this draft (403); their assigned CV access is defined separately below.

No password, account token, assessment, unpublished decision, draft slot, interviewer identity or public file URL belongs to these projections. A room appears only inside an authorized Confirmed interview projection. Private note appears only in the Executive-specific detail/note response. The token is sent in a header, never in a query or filename. All reads are side-effect-free and do not alter A01, A02 or the application created by E21.

### GET /api/applications

Purpose: My Applications (C6). Role: applicant branch below; Executive branch is defined in S1-C. No path/query/body. Success: `200` with `{"applications":[...]}`. Each item has exactly the summary fields below. Return all OWN applications, sorted by submittedAt ascending and then ID ascending for ties; this is a stable draft ordering, not server pagination. The Executive query contract is in S1-C below. No results is `200 {"applications":[]}`, never 404. In MOCK_MODE=empty this is also the response; no stale count or owner/other-applicant row is supplied.

| Summary field | Type and meaning |
|---|---|
| `id`, `campaignId`, `applicantId`, `positionId` | strings; application identity, campaign, authenticated owner and position |
| `submittedAt` | ISO 8601 timestamp with timezone; receipt of the submission |
| `status` | existing CV-screening enum: submitted, shortlisted, rejected; NOT an overall interview/result status |
| `interview` | null until canonical schedule is confirmed; then exactly {start: ISO timestamp, end: ISO timestamp, room: {id: string, name: string}} for this application |
| `result` | null until the campaign results are published; then pass or fail for this application |
| `campaign` | exactly `{id: string, name: string}` from the related campaign |
| `position` | exactly `{id: string, title: string}` from that application's position |

Errors: 400 for unsupported query as above; 401 UNAUTHENTICATED; 403 FORBIDDEN for Interviewer (Executive has the S1-C branch); 500 SERVER_ERROR for server failure. All errors use the shared error shape; only 400 carries fields. An empty or error schedule/results response must not be interpreted as an empty applications list.

### GET /api/applications/:id

Purpose: safe detail for the owner and Executive; allows opening an existing application by ID once D2 navigation is agreed. Roles: applicant owner or authorized Executive. Headers: Bearer token. Path: `id` as above; no query/body. Success: 200 with `{"application":{...}}`.

The applicant detail object has every summary field plus the following allowlisted fields; Executive adds the S1-C private extension. S1-A's POST success remains its original smaller acknowledgement and does not gain these fields.

| Detail field | Type and meaning |
|---|---|
| `email`, `phone`, `statement` | strings stored for this application, not another application of the same student |
| `windowIds` | array of chosen offered-window ID strings; availability, NOT a scheduled interview |
| `cv` | `{fileName: string, sizeBytes: integer}` metadata, or null if no metadata exists; does not prove PDF bytes are available |
| `applicant` | exactly `{name: string, studentId: string, faculty: string}` from the authenticated/authorized application's linked account; no password or token |
| `rejectionReason` | string only for status rejected AND an explicitly applicant-visible reason, otherwise null; a public field written only by the S1-C screening operation, never derived from note |

Never derive rejectionReason from internal note. The original seed has no public rejection reason; S1-C creates one only on its separate A13 reject example. Detail access is not blocked just because intake closed or the schedule became Confirmed; read-only records remain readable to authorized users.

Errors: 400 unsupported query; 401 missing/invalid token; 403 unsupported role or existing application outside user scope; 404 missing application; 500 SERVER_ERROR. A01/A02 remain independent even when applicantId is equal.

### GET /api/applications/:id/cv

Purpose: authorized PDF viewing/download, not metadata. Headers: Bearer token; path id; no query/body. Roles: applicant owner; Executive for the managed campaign; Interviewer ONLY for an explicitly assigned interview of this application in the authoritative Confirmed schedule. Confirmed assignment must match token user ID AND application ID. Position qualification, window availability, a draft assignment or knowledge of the ID is insufficient. Until Minh's canonical assignment relation is agreed/available, deny existing unconfirmed/unassigned resources with 403; missing resources remain 404; do not invent assignment IDs or grant all CVs for a position. See D8.

Success: 200 with Content-Type application/pdf and raw PDF bytes, not JSON or a redirect to static storage. Proposed binary response headers: `Content-Disposition: inline; filename="cv.pdf"`, `Cache-Control: private, no-store`. Use a fixed safe ASCII download name here; the original filename remains metadata. Apply the same private/no-store policy to read responses, including errors. These transport headers need Minh's shared response-path support and explicit runtime assertions (D10); contract-check only compares status for the body-less PDF examples, NOT headers, PDF validity or secret content.

The UI must use the common authenticated API helper to obtain a Blob and can create/revoke a local object URL. Navigating to an endpoint without an Authorization header is 401, even if an auth cookie/browser session exists; no token-in-URL or unauthenticated iframe/public link is specified. Blob URLs are local browser artifacts, not public server URLs. Do not return server file paths or internal notes alongside PDF bytes.

Errors: 400 unsupported query; 401 missing/invalid token; 403 unsupported role, existing out-of-scope application or unconfirmed/unassigned interviewer access; 404 nonexistent application, missing CV metadata or PDF bytes; 500 unexpected read failure. S3 must serve a readable protected sample PDF with honest byte-size metadata; storing the original upload is optional under the rubric.

### C6 status and schedule/result integration proposal

Do not add a new combined status enum or duplicate the screening enum under another name. Submission receipt is represented by submittedAt and existence of the record; status retains the established screening values. Map submitted to Pending Review, shortlisted to Shortlisted, and rejected to Rejected at CV screening (with public reason if supplied). FRONTEND records immediate visibility after a saved CV decision as the TEAM'S interpretation, not an explicit PO answer. A screening decision never implies an interview or final Pass/Fail.

| Aspect | Applications read contract | C6 display rule |
|---|---|---|
| Submission | id and submittedAt | A separate row and receipt time for each application |
| CV screening | existing status, public rejectionReason on detail | Show the saved screening decision for that application; never internal note |
| Interview schedule | interview: null or the Confirmed projection above | Show time/room only after canonical schedule.status is confirmed; no draft details |
| Final recruitment result | result: null, pass or fail | Expose a decision only when authoritative campaign publication is true |

Selected Son-owned design following Minh's 047a999 prep section 4, question 3: embed interview and result in GET application summaries/details. This replaces the earlier separate-read recommendation. The prep is a proposal, not an approved group schema. All normal 04 examples precede confirmation/publication and therefore return both fields as null. POST acknowledgement and compact PATCH replies are unchanged. Before confirmation, interview is null even when draft rows exist; a rejected or unscheduled application has null interview. Before publication, result is null even if an Executive has saved a decision. A CV-rejected application has null final result; status/rejectionReason convey that outcome. Join strictly by applicationId, never applicantId; A01/A02 may differ. The projection is allowlisted for the authorized application only and contains no internal assessment or draft data.

Canonical mapping remains BLOCKED on Minh: the prep describes a single campaign schedule with rows keyed by applicationId, and Executive-only results reads; it does not define interview IDs, full published-state storage or finalized 05/07 contracts. If the required canonical store fails to load, return 500 rather than disguising an error as null. Null is a real not-yet-confirmed/not-yet-published/absent value. No external endpoint or storage layout is invented here. C6 can use its application read once these adapters exist; it need not call Executive-only schedule/results endpoints.

D2 selects the owned-list lookup as a resolved Son-owned design; Location is no longer required. The detail endpoint and lookup do not prescribe Minh's frontend route. D5 is retained verbatim; its earlier reference to S1-B review-write examples is clarified here: these S1-B reads do not review E21. Review writes are S1-C work and still must precede 05 confirmation.

### S1-B example execution plan

B01-B18 below run AFTER S1-A E01-E22 in normal mode on the same future mock, before 05 schedule operations. They add no mutations. B01 therefore expects THREE studentA applications: A01, A02 and the new p-events application from E21. Its generated ID/time use quoted wildcards; seed A01/A02 values stay exact. B02-B18 are independent of E21 when run with the otherwise unchanged seed and their stated CV fixture precondition. No IDs for another newly invented account are used. No Confirmed schedule is seeded, so all interviewer CV requests below are denied, even for Content.

PDF success cases require a S3 protected sample PDF; they cannot run on today's metadata-only mock. Prepared cases Q1-Q4 below are non-executable `text`/`json` blocks to avoid mixing modes or assuming unpublished external contracts. All of this is static specification; no API PASS is claimed.

### B01 Own list after E21 includes A01 and A02

```http
GET /api/applications
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"applications":[{"id":"A01","campaignId":"sab-2026","applicantId":"u-studenta","positionId":"p-content","submittedAt":"2026-10-02T14:05:00+07:00","status":"shortlisted","campaign":{"id":"sab-2026","name":"SAB Recruitment 2026"},"position":{"id":"p-content","title":"Content Team Specialist"},"interview":null,"result":null},{"id":"A02","campaignId":"sab-2026","applicantId":"u-studenta","positionId":"p-comms","submittedAt":"2026-10-02T14:22:00+07:00","status":"shortlisted","campaign":{"id":"sab-2026","name":"SAB Recruitment 2026"},"position":{"id":"p-comms","title":"Communications Officer"},"interview":null,"result":null},{"id":"…","campaignId":"sab-2026","applicantId":"u-studenta","positionId":"p-events","submittedAt":"…","status":"submitted","campaign":{"id":"sab-2026","name":"SAB Recruitment 2026"},"position":{"id":"p-events","title":"Event Operations Coordinator"},"interview":null,"result":null}]}
```

### B02 Own A01 detail

```http
GET /api/applications/A01
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application":{"id":"A01","campaignId":"sab-2026","applicantId":"u-studenta","positionId":"p-content","submittedAt":"2026-10-02T14:05:00+07:00","status":"shortlisted","campaign":{"id":"sab-2026","name":"SAB Recruitment 2026"},"position":{"id":"p-content","title":"Content Team Specialist"},"email":"studenta@clubflow.test","phone":"0901 234 501","statement":"I write the weekly newsletter of my faculty and want to tell SAB’s event stories on its channels.","windowIds":["w-0900","w-0920","w-0940","w-1000","w-1020","w-1040"],"cv":{"fileName":"NguyễnHoàiAn_CV.pdf","sizeBytes":1258291},"applicant":{"name":"Nguyễn Hoài An","studentId":"24127301","faculty":"Information Technology"},"rejectionReason":null,"interview":null,"result":null}}
```

### B03 Own A02 remains a separate application

```http
GET /api/applications/A02
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application":{"id":"A02","campaignId":"sab-2026","applicantId":"u-studenta","positionId":"p-comms","submittedAt":"2026-10-02T14:22:00+07:00","status":"shortlisted","campaign":{"id":"sab-2026","name":"SAB Recruitment 2026"},"position":{"id":"p-comms","title":"Communications Officer"},"email":"studenta@clubflow.test","phone":"0901 234 501","statement":"I answer messages for my faculty’s student union page and would like to handle SAB’s announcements and partners.","windowIds":["w-0900","w-0920","w-0940","w-1000","w-1020","w-1040"],"cv":{"fileName":"NguyễnHoàiAn_CV.pdf","sizeBytes":1258291},"applicant":{"name":"Nguyễn Hoài An","studentId":"24127301","faculty":"Information Technology"},"rejectionReason":null,"interview":null,"result":null}}
```

### B04 Other applicant detail is forbidden

```http
GET /api/applications/A03
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error":{"code":"FORBIDDEN","message":"You may not access this resource."}}
```

### B05 Unknown application has the same error

```http
GET /api/applications/A-missing
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error":{"code":"NOT_FOUND","message":"The resource was not found."}}
```

### B06 Detail requires a token

```http
GET /api/applications/A01
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error":{"code":"UNAUTHENTICATED","message":"Sign in first."}}
```

### B07 List requires a token

```http
GET /api/applications
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error":{"code":"UNAUTHENTICATED","message":"Sign in first."}}
```

### B08 Interviewer cannot access an application list

```http
GET /api/applications
Authorization: Bearer {{token:int-comms}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error":{"code":"FORBIDDEN","message":"Your role may not do this."}}
```

### B09 Cannot select another applicant by query

```http
GET /api/applications?applicantId=u-s-ha
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error":{"code":"VALIDATION_ERROR","message":"Query parameters are not supported.","fields":{}}}
```

### B10 Owner reads protected CV bytes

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

### B11 Other applicant CV is forbidden

```http
GET /api/applications/A03/cv
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error":{"code":"FORBIDDEN","message":"You may not access this resource."}}
```

### B12 Unknown CV resource has the same error

```http
GET /api/applications/A-missing/cv
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error":{"code":"NOT_FOUND","message":"The resource was not found."}}
```

### B13 Direct PDF URL without a token is denied

```http
GET /api/applications/A01/cv
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error":{"code":"UNAUTHENTICATED","message":"Sign in first."}}
```

### B14 Executive can read a managed CV

```http
GET /api/applications/A12/cv
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/pdf
Content-Disposition: inline; filename="cv.pdf"
Cache-Control: private, no-store
```

### B15 Qualification is not a confirmed assignment

```http
GET /api/applications/A01/cv
Authorization: Bearer {{token:int-content}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error":{"code":"FORBIDDEN","message":"You may not access this resource."}}
```

### B16 Interviewer cannot guess a Communications CV

```http
GET /api/applications/A02/cv
Authorization: Bearer {{token:int-content}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error":{"code":"FORBIDDEN","message":"You may not access this resource."}}
```

### B17 Executive detail includes its private note

```http
GET /api/applications/A12
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application":{"id":"A12","campaignId":"sab-2026","applicantId":"u-s-thao","positionId":"p-events","submittedAt":"2026-10-28T21:14:00+07:00","status":"submitted","campaign":{"id":"sab-2026","name":"SAB Recruitment 2026"},"position":{"id":"p-events","title":"Event Operations Coordinator"},"email":"thao.maiphuong@univ.edu.vn","phone":"0912 345 678","statement":"I coordinated logistics for two faculty events this year: the Freshman Welcome Day for about 400 students and a charity book fair. I booked rooms, prepared check-in lists and kept a shared timeline so every volunteer knew their shift. I want to join Event Operations because I enjoy turning a plan into a day that runs on time, and I want to learn how SAB handles larger campus events with several teams working together.","windowIds":["w-0900","w-0920","w-0940","w-1000","w-1020","w-1040"],"cv":{"fileName":"MaiPhươngThảo_CV.pdf","sizeBytes":1258291},"applicant":{"name":"Mai Phương Thảo","studentId":"25127402","faculty":"Mathematics and Computer Science"},"rejectionReason":null,"note":"Ran logistics for two faculty events. Check whether she can also help on weekends.","reviewLocked":false,"interview":null,"result":null}}
```

### B18 Interviewer detail role denied before resource lookup

```http
GET /api/applications/A01
Authorization: Bearer {{token:int-content}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error":{"code":"FORBIDDEN","message":"Your role may not do this."}}
```

### Prepared cases requiring separate state or mode

Q1: restart the future mock in empty mode and send B01's GET with studentA's token; expect 200 and the following body. A real applicant with no applications has the same response, but no new demo account is assumed. B02 detail can still return a single object in empty mode; the existing recursive empty-list behavior empties its windowIds array. Never run the normal-mode expected list and the empty expected list in the same checker run.

```json
{"applications":[]}
```

Q2: in a controlled S3 fixture, an authorized existing application's metadata exists but its PDF bytes are absent. Send B10's request; expect 404 with the same missing-resource error as B12; foreign existing CV B11 returns 403. Restore the fixture before normal PDF-success cases. No deletion/setup endpoint is introduced.

```json
{"error":{"code":"NOT_FOUND","message":"The resource was not found."}}
```

Q3: after 05 can create a canonical Confirmed assignment for int-content to A01, the same authenticated B15 request must return 200 application/pdf. Existing applications without an authorized Confirmed assignment return 403; missing applications return 404. Exact state preparation is blocked on D8; this does not assume the position-to-interviewer seed is a confirmed assignment.

```text
Request: GET /api/applications/A01/cv as int-content, after an approved Confirmed assignment to A01.
Expected: 200 application/pdf, protected PDF bytes and private/no-store headers.
```

Q4: before confirmation/publication, interview/result are null. Prepare canonical confirmed rows and published decisions in an approved S3 fixture, then verify the specified interview object and per-application result. A01/A02 may have distinct times/results. Confirmed-only room data and Published-only final outcomes must never appear early. Canonical adapter preparation remains D9; no external endpoint/storage is fabricated. With error mode, each matched read route returns 500 SERVER_ERROR using the existing common shape (not a false 200 empty list); test it separately after S3.

```json
{"error":{"code":"SERVER_ERROR","message":"The server failed (MOCK_MODE=error)."}}
```

## S1-C Executive review contract draft

Review input: CONDITIONAL PASS authorizes S1-C design despite D1/D5/D8/D9 integration dependencies. This is contract work only. Son-owned implementation choices below are selected for handoff; external interfaces remain explicit proposals, not claimed cross-owner approvals. Confirmed source rules: business BR-06/07/09/14, FRONTEND PO decisions and rubric C7. No bulk actions, undo or new recruitment stages are introduced.

### Endpoint selection and authorization

Extend GET /api/applications by authenticated role instead of adding an overlapping admin-list endpoint. Applicant behavior remains the unpaginated own-list schema and rejects every query with 400 as in S1-B. Executive receives the C7 query/schema below. Interviewer gets 403 before lookup. An applicant cannot select Executive behavior with a URL, body or role parameter. Detail is also shared by role, with the Executive-only extension below. This requires updating B08/B17 expectations; the original POST is unchanged.

All Executive endpoints require Bearer authentication and managed campaign/application scope. Missing/invalid token -> 401; wrong role or existing resource outside managed scope -> 403; nonexistent campaign/application/position -> 404. Use the shared error shape. Supported queries exist only on collection/statistics/export; detail/CV/note/screening accept none. Unknown/repeated parameters, invalid types/ranges/enums or unexpected JSON mutation fields -> 400 with keyed fields; malformed JSON/media type -> 400 with fields {}. Unexpected failure -> 500. Only 400 has fields. Authenticate, resolve resources and enforce scope before serialization or mutation.

| Method | Path | Executive behavior |
|---|---|---|
| GET | /api/applications | Filtered paginated review list |
| GET | /api/applications/statistics | Counts for the entire filtered relation |
| GET | /api/applications/export | CSV for the entire filtered relation |
| GET | /api/applications/:id | Detail including Executive-only note and reviewLocked |
| PATCH | /api/applications/:id/note | Replace the single internal note |
| PATCH | /api/applications/:id/screening | Shortlist or reject this application |

Every success is 200. GET bodies are absent. The existing POST/CV endpoints remain defined in S1-A/B. Register literal statistics/export routes BEFORE /:id in the mock's first-match routing table; they are not application IDs. No additional GET note endpoint is needed: detail supplies it.

### Collection query parameters

| Query | Type/default | Rule |
|---|---|---|
| campaignId | required string | Non-empty managed campaign ID; missing is 400, nonexistent resource is 404; existing out-of-scope resource is 403 |
| q | optional string, default empty | Trim/collapse whitespace; at most 100 Unicode code points; blank means no search |
| positionId | optional string | Existing position of the selected campaign; empty is 400, nonexistent position is 404; existing out-of-scope position is 403 |
| status | optional string | submitted, shortlisted or rejected; empty/unknown is 400 |
| sortBy | optional string, default submittedAt | submittedAt, applicantName, positionTitle or status |
| sortOrder | optional string, default asc | asc or desc |
| page | optional integer text, default 1 | Positive base-10 integer, no sign/fraction/exponent/leading zero, at most Number.MAX_SAFE_INTEGER |
| pageSize | optional integer text, default 10 | Same integer format, 1 through 100 |

Search uses a literal normalized substring of EACH of application id, applicant name, studentId or application contact email; it never searches private note or statement. Normalize both query and candidate with Unicode NFD, remove combining marks, map Vietnamese d/D with stroke to d, lowercase, trim and collapse Unicode whitespace to a single space. Multiple query words stay one substring; no regex, fuzzy search or token OR is added. Thus an unaccented "nguyen hoai an" matches the seed applicant. An empty query is equivalent to omission. Debounce/cancel is a frontend responsibility, not a server timer.

Pipeline: authorized campaign relation -> AND position/status filters and search -> stable sort -> pagination. For text sort fields use the same normalized form and Unicode code-point lexical comparison; submittedAt sorts by parsed instant and status by its enum string. Always break equal primary values by application id ascending, even for descending primary order. The applicant owner list is unaffected by these Executive defaults.

200 list response is {applications: [rows], pagination: {page, pageSize, totalItems, totalPages}}. Each row has the S1-B summary fields plus applicant {name, studentId, faculty}, email and phone. It has no note, statement, CV bytes, draft schedule or unpublished result. totalItems is the filtered count BEFORE pagination; totalPages is ceil(totalItems/pageSize), or 0 when no items. A page beyond totalPages returns an empty array with honest nonzero totals if matches exist. No matches returns [] and zero totals, with the requested page/pageSize. Do not clamp the requested page silently.

### GET /api/applications/statistics

Purpose: C7 counts. Authorization: Executive and managed campaign. No path/body. Accept campaignId, q, positionId, status with exactly the same validation/filtering as list; reject sortBy/sortOrder/page/pageSize as unsupported fields rather than making counts depend on pagination. 200 response:

{totalApplications: integer, totalApplicants: integer, byStatus: {submitted: integer, shortlisted: integer, rejected: integer}}.

Scope is the ENTIRE filtered relation, not the visible page. Omit position/status/q for campaign-wide totals; label the scope in UI. totalApplicants counts distinct applicantId, totalApplications counts records; byStatus sums to totalApplications. Two positions by the same person count 2/1. In empty mode the effective relation must be empty BEFORE deriving ALL counts and pagination, giving zeros; the shared mock's late emptyLists transform does not zero numbers automatically. Failure is an error, not zero statistics. Errors: 400/401/403/404/500 as above. No analytics dashboard beyond these basic counts is introduced.

### Executive detail and private note

GET /api/applications/:id retains the exact applicant projection for applicants. The managed Executive projection adds ONLY note (string, default empty) and reviewLocked (boolean derived from authoritative Confirmed campaign state). It includes the existing applicant, statement, chosen window IDs, CV metadata, per-application screening status and public rejectionReason fields. CV bytes still use the protected CV endpoint. No private fields go to applicant/interviewer serializers; never reuse/spread the Executive response for them. B17 is updated to expect the seeded A12 note. List/statistics/CSV still exclude notes. Drawer closing/filter retention belongs to frontend state.

PATCH /api/applications/:id/note: Executive only, application in managed campaign; no query, Content-Type application/json. Required body {note: string}; empty clears it, null/missing/non-string is 400. Maximum 2,000 Unicode code points (Array.from length), an implementation limit selected here, not a PO word limit. Preserve the exact string including internal whitespace; render as text, not HTML. No append-only history or separate note object is added. Success: {application: {id: string, note: string}}. The stored note and response belong only to this application. Once Confirmed, application edits including notes are locked: 409 CONFLICT, no change. Reads remain available. Errors 400/401/403/404/409/500. Updating a note never changes a screening status or a public reason.

### PATCH /api/applications/:id/screening

Executive only; managed application; no query. Content-Type application/json. Required status is shortlisted or rejected; submitted and other values -> 400 fields.status. Optional rejectionReason is null or string, trimmed, maximum 500 Unicode code points; blank becomes null. It may accompany rejected only (a non-null reason with shortlisted -> 400 fields.rejectionReason). This public field is explicitly optional per FRONTEND Q6; no mandatory reason or text copied from internal note. Store it separately and return it to the owner only for rejected applications; no final pass/fail field is changed.

Allowed new transitions: submitted -> shortlisted, submitted -> rejected. Repeating the same target before Confirmed is idempotent: 200, no change; if a provided reason differs from the saved one, return 409 rather than implementing an edit/undo workflow. Omitted reason on a repeat retains the saved reason. shortlisted -> rejected and rejected -> shortlisted are 409; there is no undo/reset to submitted. These minimal terminal-transition choices are selected Son-owned rules D11, not claimed explicit PO restrictions. Confirmed always locks mutations (including same-target retries): 409 and no change. Intake closing alone does not prevent screening before confirmation. Assessments/final results remain separate later operations owned by Minh/S2.

Success: {application: {id: string, status: string, rejectionReason: string|null}}. Response contains no note. Update/retain the selected row from this response, then refetch the current filtered list/statistics through their APIs as needed; no page reload, and no invented local counts. Only the addressed application can change. Errors: 400 validation, 401 auth, 403 role, 403 scope denial, 404 missing, 409 transition/Confirmed lock, 500 server failure. Every failed operation is atomic with no partial status/reason/note change.

### GET /api/applications/export

Executive only in managed campaign. No body/path params. Accept campaignId, q, positionId, status, sortBy and sortOrder with the SAME semantics/defaults as list; reject page/pageSize (400). Export ALL filtered rows, never only the current page. Success: 200, Content-Type text/csv; charset=utf-8, Content-Disposition attachment; filename="clubflow-applications.csv", Cache-Control private, no-store. Filename is fixed ASCII, not user input. Common error responses remain JSON 400/401/403/404/500, not CSV with an error row.

CSV columns in exact order: id, applicantName, studentId, email, campaignId, campaignName, positionId, positionTitle, submittedAt, status. Exclude note, statement, CV content/URL/path, phone, availability, assessment and unpublished result. UTF-8 with BOM (EF BB BF), CRLF record separators, header always present. Quote EVERY cell, double each internal double quote, preserve embedded commas/newlines inside quotes. Before CSV escaping, neutralize a cell if its first non-whitespace character is =, +, - or @, or its original first character is tab/CR/LF: prefix an ASCII apostrophe to the entire original cell. This also covers attacks preceded by whitespace. Apply to every cell, including IDs and names, rather than trusting fields. Do not change the stored data. Exact spreadsheet behavior still needs S3/browser/export verification; no claim that quoting alone prevents formulas. Empty result/mode -> BOM plus header and CRLF, no data rows. Statistics/list must use the same filtered relation and authorization.

The checker only checks status for a body-less CSV example. The sample text below and static CSV checks verify the intended serialization, not a live download or HTTP headers.

### S1-C example execution plan

Append C01-C34 AFTER the 40 existing pairs, in the same normal-mode run before 05. S3 fixture choice (selected Son-owned design): the E21-created application has server ID A13, as the next fresh-seed fixture after A01-A12; clients still treat IDs as opaque and must NOT infer them. E21's wildcard remains valid. This fixed mock-example ID permits later review requests without unsupported checker capture/substitution variables. If a future owner changes ID allocation, revise these examples first with Changes; do not pretend an unknown ID can be used by the checker.

Start: 13 applications/11 applicants, 8 shortlisted/3 rejected/2 submitted. C17 edits A01's private note only, C22 shortlists A12, C23 rejects A13, C33 clears A01's test note. A01/A02 keep their original statuses and payloads; A13 stays a separate record. End: 9 shortlisted/4 rejected/0 submitted; the existing eight shortlisted interviews are preserved, and A12 becomes eligible for subsequent scheduling. Anh/Minh must still close intake and supply schedule state; no lifecycle endpoint is invented here. Each scenario is sequenced explicitly; do not run later expected counts on a fresh seed without E21 and preceding mutations.

### C01 Executive list first page

```http
GET /api/applications?campaignId=sab-2026&pageSize=2
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"applications":[{"id":"A03","campaignId":"sab-2026","applicantId":"u-s-ha","positionId":"p-content","submittedAt":"2026-09-18T09:41:00+07:00","status":"shortlisted","campaign":{"id":"sab-2026","name":"SAB Recruitment 2026"},"position":{"id":"p-content","title":"Content Team Specialist"},"applicant":{"name":"Lê Thu Hà","studentId":"24127118","faculty":"Information Technology"},"email":"ha.lethu@univ.edu.vn","phone":"0901 234 502","interview":null,"result":null},{"id":"A04","campaignId":"sab-2026","applicantId":"u-s-huy","positionId":"p-events","submittedAt":"2026-09-21T20:10:00+07:00","status":"shortlisted","campaign":{"id":"sab-2026","name":"SAB Recruitment 2026"},"position":{"id":"p-events","title":"Event Operations Coordinator"},"applicant":{"name":"Trần Gia Huy","studentId":"23127045","faculty":"Mathematics and Computer Science"},"email":"huy.trangia@univ.edu.vn","phone":"0901 234 503","interview":null,"result":null}],"pagination":{"page":1,"pageSize":2,"totalItems":13,"totalPages":7}}
```

### C02 Unaccented Vietnamese search

```http
GET /api/applications?campaignId=sab-2026&q=++nguyen+hoai+an++
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"applications":[{"id":"A01","campaignId":"sab-2026","applicantId":"u-studenta","positionId":"p-content","submittedAt":"2026-10-02T14:05:00+07:00","status":"shortlisted","campaign":{"id":"sab-2026","name":"SAB Recruitment 2026"},"position":{"id":"p-content","title":"Content Team Specialist"},"applicant":{"name":"Nguyễn Hoài An","studentId":"24127301","faculty":"Information Technology"},"email":"studenta@clubflow.test","phone":"0901 234 501","interview":null,"result":null},{"id":"A02","campaignId":"sab-2026","applicantId":"u-studenta","positionId":"p-comms","submittedAt":"2026-10-02T14:22:00+07:00","status":"shortlisted","campaign":{"id":"sab-2026","name":"SAB Recruitment 2026"},"position":{"id":"p-comms","title":"Communications Officer"},"applicant":{"name":"Nguyễn Hoài An","studentId":"24127301","faculty":"Information Technology"},"email":"studenta@clubflow.test","phone":"0901 234 501","interview":null,"result":null},{"id":"A13","campaignId":"sab-2026","applicantId":"u-studenta","positionId":"p-events","submittedAt":"2026-10-20T10:00:00+07:00","status":"submitted","campaign":{"id":"sab-2026","name":"SAB Recruitment 2026"},"position":{"id":"p-events","title":"Event Operations Coordinator"},"applicant":{"name":"Nguyễn Hoài An","studentId":"24127301","faculty":"Information Technology"},"email":"studenta@clubflow.test","phone":"0901 234 501","interview":null,"result":null}],"pagination":{"page":1,"pageSize":10,"totalItems":3,"totalPages":1}}
```

### C03 Combined filter descending sort and pagination

```http
GET /api/applications?campaignId=sab-2026&positionId=p-content&status=shortlisted&sortOrder=desc&pageSize=1
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"applications":[{"id":"A07","campaignId":"sab-2026","applicantId":"u-s-linh","positionId":"p-content","submittedAt":"2026-10-06T08:15:00+07:00","status":"shortlisted","campaign":{"id":"sab-2026","name":"SAB Recruitment 2026"},"position":{"id":"p-content","title":"Content Team Specialist"},"applicant":{"name":"Vũ Mai Linh","studentId":"25127033","faculty":"Information Technology"},"email":"linh.vumai@univ.edu.vn","phone":"0901 234 506","interview":null,"result":null}],"pagination":{"page":1,"pageSize":1,"totalItems":3,"totalPages":3}}
```

### C04 Second page

```http
GET /api/applications?campaignId=sab-2026&page=2&pageSize=2
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"applications":[{"id":"A05","campaignId":"sab-2026","applicantId":"u-s-bao","positionId":"p-comms","submittedAt":"2026-09-25T11:30:00+07:00","status":"shortlisted","campaign":{"id":"sab-2026","name":"SAB Recruitment 2026"},"position":{"id":"p-comms","title":"Communications Officer"},"applicant":{"name":"Phạm Quốc Bảo","studentId":"24127260","faculty":"Electronics and Telecommunications"},"email":"bao.phamquoc@univ.edu.vn","phone":"0901 234 504","interview":null,"result":null},{"id":"A06","campaignId":"sab-2026","applicantId":"u-s-thang","positionId":"p-events","submittedAt":"2026-09-29T16:48:00+07:00","status":"shortlisted","campaign":{"id":"sab-2026","name":"SAB Recruitment 2026"},"position":{"id":"p-events","title":"Event Operations Coordinator"},"applicant":{"name":"Đỗ Đức Thắng","studentId":"23127412","faculty":"Physics and Engineering Physics"},"email":"thang.doduc@univ.edu.vn","phone":"0901 234 505","interview":null,"result":null}],"pagination":{"page":2,"pageSize":2,"totalItems":13,"totalPages":7}}
```

### C05 Page beyond final page

```http
GET /api/applications?campaignId=sab-2026&page=99
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"applications":[],"pagination":{"page":99,"pageSize":10,"totalItems":13,"totalPages":2}}
```

### C06 No search matches

```http
GET /api/applications?campaignId=sab-2026&q=zz-no-match-zz
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"applications":[],"pagination":{"page":1,"pageSize":10,"totalItems":0,"totalPages":0}}
```

### C07 Campaign statistics before review

```http
GET /api/applications/statistics?campaignId=sab-2026
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"totalApplications":13,"totalApplicants":11,"byStatus":{"submitted":2,"shortlisted":8,"rejected":3}}
```

### C08 Filtered statistics count records and unique people

```http
GET /api/applications/statistics?campaignId=sab-2026&positionId=p-content
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"totalApplications":4,"totalApplicants":4,"byStatus":{"submitted":0,"shortlisted":3,"rejected":1}}
```

### C09 Filtered CSV excludes pagination and notes

```http
GET /api/applications/export?campaignId=sab-2026&positionId=p-content&status=shortlisted
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: text/csv; charset=utf-8
Content-Disposition: attachment; filename="clubflow-applications.csv"
Cache-Control: private, no-store
```

### C10 Executive list requires authentication

```http
GET /api/applications?campaignId=sab-2026
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error":{"code":"UNAUTHENTICATED","message":"Sign in first."}}
```

### C11 Applicant cannot request admin queries

```http
GET /api/applications?campaignId=sab-2026
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error":{"code":"VALIDATION_ERROR","message":"Query parameters are not supported.","fields":{}}}
```

### C12 Applicant cannot read admin statistics

```http
GET /api/applications/statistics?campaignId=sab-2026
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error":{"code":"FORBIDDEN","message":"Your role may not do this."}}
```

### C13 Interviewer cannot export

```http
GET /api/applications/export?campaignId=sab-2026
Authorization: Bearer {{token:int-content}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error":{"code":"FORBIDDEN","message":"Your role may not do this."}}
```

### C14 Invalid page

```http
GET /api/applications?campaignId=sab-2026&page=0
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error":{"code":"VALIDATION_ERROR","message":"Some fields are not valid.","fields":{"page":"Enter a positive integer page."}}}
```

### C15 Unknown campaign not found

```http
GET /api/applications?campaignId=campaign-missing
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error":{"code":"NOT_FOUND","message":"The resource was not found."}}
```

### C16 Executive drawer before note change

```http
GET /api/applications/A01
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application":{"id":"A01","campaignId":"sab-2026","applicantId":"u-studenta","positionId":"p-content","submittedAt":"2026-10-02T14:05:00+07:00","status":"shortlisted","campaign":{"id":"sab-2026","name":"SAB Recruitment 2026"},"position":{"id":"p-content","title":"Content Team Specialist"},"email":"studenta@clubflow.test","phone":"0901 234 501","statement":"I write the weekly newsletter of my faculty and want to tell SAB’s event stories on its channels.","windowIds":["w-0900","w-0920","w-0940","w-1000","w-1020","w-1040"],"cv":{"fileName":"NguyễnHoàiAn_CV.pdf","sizeBytes":1258291},"applicant":{"name":"Nguyễn Hoài An","studentId":"24127301","faculty":"Information Technology"},"rejectionReason":null,"note":"","reviewLocked":false,"interview":null,"result":null}}
```

### C17 Save note on A01 only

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

### C18 A02 note and status unchanged

```http
GET /api/applications/A02
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application":{"id":"A02","campaignId":"sab-2026","applicantId":"u-studenta","positionId":"p-comms","submittedAt":"2026-10-02T14:22:00+07:00","status":"shortlisted","campaign":{"id":"sab-2026","name":"SAB Recruitment 2026"},"position":{"id":"p-comms","title":"Communications Officer"},"email":"studenta@clubflow.test","phone":"0901 234 501","statement":"I answer messages for my faculty’s student union page and would like to handle SAB’s announcements and partners.","windowIds":["w-0900","w-0920","w-0940","w-1000","w-1020","w-1040"],"cv":{"fileName":"NguyễnHoàiAn_CV.pdf","sizeBytes":1258291},"applicant":{"name":"Nguyễn Hoài An","studentId":"24127301","faculty":"Information Technology"},"rejectionReason":null,"note":"","reviewLocked":false,"interview":null,"result":null}}
```

### C19 Applicant A01 detail never exposes the private note

```http
GET /api/applications/A01
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application":{"id":"A01","campaignId":"sab-2026","applicantId":"u-studenta","positionId":"p-content","submittedAt":"2026-10-02T14:05:00+07:00","status":"shortlisted","campaign":{"id":"sab-2026","name":"SAB Recruitment 2026"},"position":{"id":"p-content","title":"Content Team Specialist"},"email":"studenta@clubflow.test","phone":"0901 234 501","statement":"I write the weekly newsletter of my faculty and want to tell SAB’s event stories on its channels.","windowIds":["w-0900","w-0920","w-0940","w-1000","w-1020","w-1040"],"cv":{"fileName":"NguyễnHoàiAn_CV.pdf","sizeBytes":1258291},"applicant":{"name":"Nguyễn Hoài An","studentId":"24127301","faculty":"Information Technology"},"rejectionReason":null,"interview":null,"result":null}}
```

### C20 Applicant cannot edit note

```http
PATCH /api/applications/A01/note
Authorization: Bearer {{token:studentA}}
Content-Type: application/json

{"note":"Not allowed"}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error":{"code":"FORBIDDEN","message":"Your role may not do this."}}
```

### C21 Interviewer cannot shortlist

```http
PATCH /api/applications/A12/screening
Authorization: Bearer {{token:int-content}}
Content-Type: application/json

{"status":"shortlisted"}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error":{"code":"FORBIDDEN","message":"Your role may not do this."}}
```

### C22 Shortlist A12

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

### C23 Reject A13 with an optional public reason

```http
PATCH /api/applications/A13/screening
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"status":"rejected","rejectionReason":"We need more event coordination experience."}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application":{"id":"A13","status":"rejected","rejectionReason":"We need more event coordination experience."}}
```

### C24 A01 remains independently shortlisted

```http
GET /api/applications/A01
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application":{"id":"A01","campaignId":"sab-2026","applicantId":"u-studenta","positionId":"p-content","submittedAt":"2026-10-02T14:05:00+07:00","status":"shortlisted","campaign":{"id":"sab-2026","name":"SAB Recruitment 2026"},"position":{"id":"p-content","title":"Content Team Specialist"},"email":"studenta@clubflow.test","phone":"0901 234 501","statement":"I write the weekly newsletter of my faculty and want to tell SAB’s event stories on its channels.","windowIds":["w-0900","w-0920","w-0940","w-1000","w-1020","w-1040"],"cv":{"fileName":"NguyễnHoàiAn_CV.pdf","sizeBytes":1258291},"applicant":{"name":"Nguyễn Hoài An","studentId":"24127301","faculty":"Information Technology"},"rejectionReason":null,"interview":null,"result":null}}
```

### C25 A02 remains independently shortlisted

```http
GET /api/applications/A02
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application":{"id":"A02","campaignId":"sab-2026","applicantId":"u-studenta","positionId":"p-comms","submittedAt":"2026-10-02T14:22:00+07:00","status":"shortlisted","campaign":{"id":"sab-2026","name":"SAB Recruitment 2026"},"position":{"id":"p-comms","title":"Communications Officer"},"email":"studenta@clubflow.test","phone":"0901 234 501","statement":"I answer messages for my faculty’s student union page and would like to handle SAB’s announcements and partners.","windowIds":["w-0900","w-0920","w-0940","w-1000","w-1020","w-1040"],"cv":{"fileName":"NguyễnHoàiAn_CV.pdf","sizeBytes":1258291},"applicant":{"name":"Nguyễn Hoài An","studentId":"24127301","faculty":"Information Technology"},"rejectionReason":null,"interview":null,"result":null}}
```

### C26 No undo from rejected

```http
PATCH /api/applications/A09/screening
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"status":"shortlisted"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error":{"code":"CONFLICT","message":"This screening decision cannot be changed."}}
```

### C27 No switch from shortlisted to rejected

```http
PATCH /api/applications/A01/screening
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"status":"rejected"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error":{"code":"CONFLICT","message":"This screening decision cannot be changed."}}
```

### C28 No reset to submitted

```http
PATCH /api/applications/A12/screening
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"status":"submitted"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error":{"code":"VALIDATION_ERROR","message":"Some fields are not valid.","fields":{"status":"Choose shortlisted or rejected."}}}
```

### C29 Reject reason too long

```http
PATCH /api/applications/A13/screening
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"status":"rejected","rejectionReason":"xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error":{"code":"VALIDATION_ERROR","message":"Some fields are not valid.","fields":{"rejectionReason":"Use at most 500 characters."}}}
```

### C30 Statistics after both review decisions

```http
GET /api/applications/statistics?campaignId=sab-2026
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"totalApplications":13,"totalApplicants":11,"byStatus":{"submitted":0,"shortlisted":9,"rejected":4}}
```

### C31 Repeat same shortlist is idempotent before confirmation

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

### C32 Note too long

```http
PATCH /api/applications/A01/note
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"note":"xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error":{"code":"VALIDATION_ERROR","message":"Some fields are not valid.","fields":{"note":"Use at most 2000 characters."}}}
```

### C33 Clear test note without changing screening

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

### C34 Applicant sees public rejection reason on its own A13

```http
GET /api/applications/A13
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application":{"id":"A13","campaignId":"sab-2026","applicantId":"u-studenta","positionId":"p-events","submittedAt":"2026-10-20T10:00:00+07:00","status":"rejected","campaign":{"id":"sab-2026","name":"SAB Recruitment 2026"},"position":{"id":"p-events","title":"Event Operations Coordinator"},"email":"studenta@clubflow.test","phone":"0901 234 501","statement":"I want to help organize club events.","windowIds":["w-0900","w-0920","w-0940"],"cv":{"fileName":"cv.pdf","sizeBytes":5242880},"applicant":{"name":"Nguyễn Hoài An","studentId":"24127301","faculty":"Information Technology"},"rejectionReason":"We need more event coordination experience.","interview":null,"result":null}}
```

### Prepared locked, empty and CSV cases

After an approved 05 lifecycle fixture has set Confirmed, send C17 or C22 again with exec token: expect 409 CONFLICT, message "The confirmed campaign is read-only.", no fields and no mutation (including idempotent retries). This separate fixture is required; no invented schedule endpoint, header or client-controlled reviewLocked flag is accepted. Do not confirm during this file's normal run.

With the future mock in empty mode, Executive list uses applications [] and pagination totalItems/totalPages 0; statistics gives totalApplications/totalApplicants and all byStatus counts 0; CSV has BOM/header only. This is not the same as normal mode page 99, which still reports 13 matches. Unknown application mutation is 404; existing out-of-scope mutation is 403 with no partial write. These prepared cases need S3/05 setup and are not mixed into normal expected answers.

CSV serialization assertions after S3 must check header/content type/BOM/CRLF, filtered row IDs, no note/statement/CV data and formula protection. Test synthetic cell strings in memory (not a new seed mutation): =1+1, whitespace followed by @SUM(1), +cmd, -1, leading tab/CR/LF, Vietnamese names, commas, quotes and embedded newlines. All must round-trip with the documented apostrophe prefix and quoting. A body-less checker example alone cannot establish these properties.

### S1-C decisions and full endpoint handoff

D1-D10 remain recorded below. Finalization supersedes the earlier masked-404 proposal: D7 follows README. D5 is the shared-table checkpoint condition; lifecycle/profile dependencies limit integration, not completion of Son-owned design. RESOLVED (Son design) labels implementation choices, not PO mandates or teammate approval.

| Decision | Status/source | Selected design, reason and effect | Owner to coordinate |
|---|---|---|---|
| D11 review transitions | RESOLVED (Son design); BR-07/14 and rubric C7 require per-application review and Confirmed lock but leave pre-confirmation reversals unspecified | Minimal submitted-to-shortlisted/rejected transitions and same-target idempotency; no undo/switch. This is a Son-owned minimal workflow; no extra workflow built. | Son; communicate to Minh for schedule consumption |
| D12 query and statistic scope | RESOLVED (Son design); BR-06/09, rubric C7 | Shared role-based collection; normalized Vietnamese substring search; stable sort and page/pageSize; statistics across all filtered matches. No extra endpoint alias or advanced analytics. | Son; Minh registers role/endpoint rows |
| D13 private/public text | RESOLVED (Son design) serialization limits; privacy/public reason supported by FRONTEND Q6 and business section 2 | note string <=2000 code points, optional rejectionReason <=500, separate storage/projections. Notes locked after Confirmed following application read-only requirement. | Son; inform Minh of lifecycle gate dependency |
| D14 CSV | RESOLVED (Son design); BR-09 and rubric C7 | Full filtered export, allowlisted columns, UTF-8 BOM, quote/escape and formula neutralization; no sensitive notes/files exported. | Son; S3 byte/header checks |
| D15 sequence fixture | RESOLVED (Son design); current A01-A12 seed and tool's lack of application-ID capture | E21 emits fixture A13; C22/C23 leave 0 submitted without changing original A01/A02 decisions. Clients never infer IDs. No mock edited now. | Son S3; Minh/Anh validate later 05 setup |
| Method | Path | Roles | File |
|---|---|---|---|
| POST | /api/applications | applicant | 04-applications.md |
| GET | /api/applications | applicant (own), executive (managed query) | 04-applications.md |
| GET | /api/applications/:id | applicant (own), executive (managed; private extension) | 04-applications.md |
| GET | /api/applications/:id/cv | applicant (own), executive, assigned Confirmed interviewer | 04-applications.md |
| GET | /api/applications/statistics | executive | 04-applications.md |
| GET | /api/applications/export | executive | 04-applications.md |
| PATCH | /api/applications/:id/note | executive | 04-applications.md |
| PATCH | /api/applications/:id/screening | executive | 04-applications.md |

## Decision reconciliation and checkpoint assessment

Historical snapshots: b0e9e24 and 2b35ba5 preceded shared updates. Current prep integrates origin/main cbd2ce7 via merge, preserving all three local documentation commit hashes. 047a999 adds only PA3-minh-prep.md, not 05/07. Review/cross-check rules now apply; no main publication is authorized.

RESOLVED means adequate repository evidence for the stated scope. PROVISIONAL means a usable design chosen for Son's draft, with external interfaces still proposals. BLOCKED means the stated integration/checkpoint cannot be completed safely without the missing owner-controlled information. A blocked integration does not prevent independent contract design.

| Decision | Classification | Verified source and conclusion | Current choice and remaining effect |
|---|---|---|---|
| D1 C5 profile | BLOCKED | 01-auth.md user schema and mock publicUser return only id/name/email/role; users.json has studentId/faculty/phone. FRONTEND requires all five profile values. | Server derives identity from token/account as specified. Recommend Minh extend the applicant auth profile; C5 prefill awaits an actual owner-defined API. No auth schema is invented. |
| D2 duplicate navigation | RESOLVED (Son design) | README error shape has no reference field; S1-B owns the complete applicant list and detail draft. Location was never approved. | Select owned-list lookup by campaignId + positionId after 409, then read the matched own id. No shared helper/header change required. UI route mapping remains Minh's work. |
| D3 campaign/windows | PROVISIONAL | campaigns.json and meeting prep section 5.3 agree on sab-2026, position IDs, interviewWindows IDs, windowIds and clock.json. No 02/03 read contract exists. | Reuse those identifiers and demo clock in Son's request validation. Anh still defines read paths and lifecycle exposure; no parallel schema or endpoint is added. |
| D4 submission-example account | RESOLVED (S1-A/B examples only) | applications.json has studentA/A01/p-content and A02/p-comms, but no studentA/p-events. Campaign seed offers p-events; business BR-05 permits distinct positions. | Existing E21 safely specifies a new distinct-position application with the existing demo account. No fresh account is required for this checkpoint. A fresh two-new-applications UI scenario is separate integration work, not claimed complete. |
| D5 shared sequence/checkpoint | BLOCKED | README requires resource endpoints and its common table in the same commit; CLAUDE assigns that table to Minh. Table contains auth only. 05/07 and full lifecycle preparation are absent. | Keep E01-E22 then non-mutating B01-B18; S1-C C22/C23 review pending applications before later confirmation. Minh must prepare the twelve S1/S2 table rows in the same checkpoint; no separate fake S1-A/S1-B history is created. |
| D6 duplicate/closed precedence | RESOLVED (Son design) | BR-05 requires opening the existing record; no source defines precedence for simultaneous duplicate and closed state. | Retain Son's explicit order for valid forms: duplicate before closed. It creates nothing and enables old-record lookup; it is an implementation choice, not a claimed PO answer. |
| D7 detail/CV privacy and public reason | RESOLVED | README: wrong role/user 403, missing resource 404; business section 2 and FRONTEND Q6 define privacy/public reason. | Follow shared statuses; no masked-404 exception. Explicit serializers exclude notes from applicant/interviewer. No new Minh approval is asserted. |
| D8 interviewer assignment | BLOCKED | Business section 2/BR-14 requires assigned Confirmed interviews; interviewers.json describes position qualification/availability only. No canonical 05 assignment relation exists. | Deny positive CV access until canonical assignment is verifiable: existing unauthorized resource 403, missing resource 404. Do not derive rights from qualification or invent a schedule schema. Applicant/Executive CV design can proceed. |
| D9 C6 schedule/results | RESOLVED Son-owned projection; BLOCKED canonical integration | Minh prep 047a999 section 4 Q3 proposes embedding interview/result; no finalized 05/07 exists. | Adopt null-gated interview/result on GET application projections. Minh must supply authoritative Confirmed/published mapping; his prep is not claimed approved. |
| D10 PDF and headers | RESOLVED (Son design) | Seed has file metadata only; mock supports binary bodies with headers; rubric permits mock CV storage stand-ins. | Son selects a readable protected sample PDF for S3, with honest metadata and explicit byte/header tests. Any shared response-path adaptation stays Minh-owned. This is future implementation/testing, not a need to seek approval for an extra endpoint. |

Already established team decisions are used directly, not held for approval again: immediate saved CV screening visibility is the team's committed interpretation in FRONTEND/825d9fc (not a direct PO quote); status stays submitted/shortlisted/rejected with pass/fail separate; confirmed schedules and published results are separate lifecycle gates; CV notes stay private. These agree with the business description and rubric. Finalization resolves D7 by adopting the shared README.

Formal contract checkpoint still awaits Minh synchronizing the twelve README rows (or an explicit narrow edit authorization). The user now authorizes publishing these drafts on a prep branch for review without changing README. This prep commit is not represented as fulfillment of the finalized contract-registration rule. No implementation may treat the draft as a registered API baseline.

Use the complete eight-signature endpoint table in the S1-C handoff above. The four-signature S1-A/B-only table is superseded.

After table synchronization, the candidate message is docs(api): specify applications and assessments contracts, including 04, 06, synchronized README and related personal documentation. No contract commit is performed while the shared-table condition is unmet.

## Remaining S1 work

Son-owned S1 design is finalized for handoff. Shared README registration is the remaining contract checkpoint condition. C5 profile and C6 schedule/results await owner-defined interfaces; S3 runtime verification follows the contract commit.

## Shared registration handoff (proposal for Minh)

Copy these twelve rows into the common README endpoint table alongside the two existing auth rows, in the SAME commit as 04 and 06. This table is a proposal, not applied registration or permission to edit the shared file. No status convention change is requested.

| Method | Path | Roles | File |
|---|---|---|---|
| POST | /api/applications | applicant | 04-applications.md |
| GET | /api/applications | applicant, executive | 04-applications.md |
| GET | /api/applications/:id | applicant owner, managed executive | 04-applications.md |
| GET | /api/applications/:id/cv | applicant owner, managed executive, assigned Confirmed interviewer | 04-applications.md |
| GET | /api/applications/statistics | managed executive | 04-applications.md |
| GET | /api/applications/export | managed executive | 04-applications.md |
| PATCH | /api/applications/:id/note | managed executive | 04-applications.md |
| PATCH | /api/applications/:id/screening | managed executive | 04-applications.md |
| GET | /api/interviews | interviewer | 06-assessments.md |
| GET | /api/interviews/:id | assigned Confirmed interviewer | 06-assessments.md |
| GET | /api/interviews/:id/assessment | assigned Confirmed interviewer, managed executive | 06-assessments.md |
| POST | /api/interviews/:id/assessment | assigned Confirmed interviewer | 06-assessments.md |

Publication: prep/24-son-s1-s2 follows scope/issue-description naming for the documented Son prep issue #24. Minh reviews Son; Anh cross-checks the working app after merge. Preserve the three original commits; merge origin/main rather than rewriting their hashes. Draft review does not authorize main merge or shared README editing. Common registration must be coordinated before final contract acceptance.

## Changes

- 2026-11-21: added the S1-A submission-only draft with one multipart endpoint, field/error definitions, seed-aware examples and explicit pending integration decisions. No frontend currently calls it; it has not been registered in the shared endpoint table or implemented by the mock.

- 2026-11-21: S1-B added read-only list/detail/protected CV drafts, B01-B18 and prepared cases, state/privacy rules and D7-D10; preserved S1-A POST validation/examples and D1-D6. Updated scope/endpoint summary and historical duplicate-reference text to match the added read draft; no runtime or shared-file changes.

- 2026-11-21: reconciled D1-D10 against actual local/remote-main evidence; selected owned-list duplicate lookup instead of requiring Location, scoped D4 resolution to current examples, documented the 403/404 policy conflict and exact shared-table checkpoint blocker. Existing 40 example pairs and POST validations remain unchanged.

- 2026-11-21: S1-C extends Executive list/detail by role and adds statistics/export/note/screening. Added C01-C34 after E/B examples; B08 now tests Interviewer denial and B17 includes the Executive-only note. POST and applicant privacy remain unchanged. Query/text/transition/CSV choices and A13 sequence fixture are PROVISIONAL; eight endpoints await Minh registration.

- 2026-11-21: finalized Son-owned design; adopted README 403 wrong role/user and 404 missing resources in B04/B11/B15/B16; corrected checkpoint snapshots. No shared-file or runtime change.

- 2026-11-21: prep reconciliation with 047a999 adopts Son-owned null-gated interview/result GET projections; canonical mappings remain pending. Draft publication follows explicit user instruction, with shared registration required before final acceptance.
