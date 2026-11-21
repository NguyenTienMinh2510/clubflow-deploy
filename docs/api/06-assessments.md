# Interview assessments

## Status, evidence and scope

S2 contract finalized for handoff for C10, owner Nguyen Truong Son (24127233), 2026-11-21. No route, mock state, binary fixture or frontend is implemented here. Only this contract and the personal brief/log are changed. 04-applications.md remains untouched.

Historical review handoff (the status discrepancy is now resolved by finalization): CONDITIONAL PASS - approved to proceed to S2. The reviewer relied on the Agent report and did not inspect the source diff directly. The 8 applications endpoints and 74 examples have static-check evidence only. Contract registration is still incomplete. Note-lock policy, literal-route ordering, shared-state sequencing and the 403/404 discrepancy are review follow-ups, not confirmed API bugs. The personal brief/AI-LOG were subsequently committed in documentation-only checkpoint 0d2126e; the S1 contract itself is still uncommitted.

Sources: business description v1.1 scope/section 2, BR-10/BR-14 and section 6; FRONTEND.md assessment, CV access and result decisions; rubric C10; common docs/api/README.md and 01-auth.md; S1 authorized CV/read rules. After merging origin/main cbd2ce7, no 03-interview-setup.md, 05-schedule.md or 07-results.md exists. Minh's 047a999 adds PA3-minh-prep.md only, explicitly a discussion draft. No duplicate of an existing schedule-read API was found; only a proposal can be made until Minh's resource is defined.

Business scope explicitly says at most one interview per application, exactly one interviewer per interview and at most one assessment per interview. Uniqueness is therefore interviewId (also at most one assessment per application through that relation), NOT a key allowing another assessment when the interviewer changes. No multi-interviewer ambiguity remains for PA3; a broader workflow is outside scope.

## Reconciliation with Minh prep 047a999

Minh proposes Executive-only /api/schedule reads and lifecycle writes, plus Executive-only /api/results and applicant notifications. These do not duplicate S2's interviewer-scoped /api/interviews reads or assessment endpoints. schedule.status uses lowercase confirmed in that proposal; it must gate every assigned interview read and CV access. Schedule rows are keyed by applicationId and contain start/end/interviewerId/roomId; S2 can adapt these to its safe room/applicant projection, but no canonical interviewId or finalized schema exists yet. Assessment identity remains interviewId, with applicationId derived from that canonical relation, not supplied by the caller. Results hasAssessment must derive from assessment existence for its application's unique interview.

Two integration disagreements remain explicit: Minh's proposed manual assignment of A08 outside interviewer availability conflicts with business BR-10 and is not adopted without an authoritative decision; and his original eight-shortlisted fixture must account for S1's ninth shortlisted A12. A08/clock are still BLOCKED. The meeting script's items/total/page/pageSize pagination is a proposal awaiting meeting decisions, not a new mandatory convention; Son's documented response remains selected for this prep. Any earlier-close example in 02 must be coordinated with 04's successful submission and 05's open-campaign negative case.

## Endpoint handoff proposed for Minh

| Method | Path | Roles | Purpose |
|---|---|---|---|
| GET | /api/interviews | interviewer | Own assigned Confirmed interviews |
| GET | /api/interviews/:id | assigned interviewer | Authorized interview detail |
| GET | /api/interviews/:id/assessment | assigned interviewer, managed Executive | Read the existing assessment or null |
| POST | /api/interviews/:id/assessment | assigned interviewer | Submit one assessment after the interview |

These paths are PROVISIONAL S2 projections; if 05 defines the first two reads, reuse that API and reconcile this file before implementation/registration, without adding aliases. Proposed read fields below are NOT declarations of Minh's canonical schedule storage schema. Mapping ID/application/interviewer/room/time and confirmation state is BLOCKED on A1. No separate CV endpoint is created: reuse GET /api/applications/:id/cv from 04-applications.md.

## Shared authorization and errors

Every endpoint requires Authorization: Bearer <token>. Derive role/user from token. Follow README: 401 missing/invalid token; 403 wrong role or existing interview/application outside caller scope, including unconfirmed/unassigned access; 404 nonexistent interview/application. Resource denial body is {"error":{"code":"FORBIDDEN","message":"You may not access this resource."}}; missing body is {"error":{"code":"NOT_FOUND","message":"The resource was not found."}}. No private data appears in errors. Only 400 has fields; state conflicts 409, unexpected failures 500. A3/D7 are RESOLVED by the existing common convention.

Assigned-interviewer access requires ALL of: authoritative schedule is Confirmed; the interview belongs to the current campaign and a real application; interviewerId equals token user ID; that interviewer is responsible for the application's position according to approved interview setup. Position qualification alone is insufficient. Neither a guessed interview/application ID nor draft scheduling grants access. A user responsible for multiple positions may read only the actual assigned applications. Department is not a substitute for the role or assignment. Under the current seed int-content has no Communications position and must not read its interviews/CVs/assessments. Deny access while canonical assignment/confirmation cannot be verified.

Executive assessment read requires the interview's linked application/campaign to be within that Executive's managed scope, as in S1. Do not assume the executive role grants arbitrary campaign access. Applicants cannot read any assessment even after final results are Published. A public Pass/Fail decision does not publish interviewer comments, scores or recommendations. Exclude Executive internal note, other applicants' data, passwords, tokens, raw schedule drafts and final unpublished decisions from every projection. No static/public CV URL, token in URL or filesystem path is returned.

Unknown/repeated query parameters are 400 with fields {} and message "Query parameters are not supported.". GET requests have no body. Detail and assessment routes accept no query. Error mode retains the mock's existing 500 override for matched routes except sign-in; do not interpret that mode as an authorization test. Normal/empty/slow reads and form retries must keep their own loading/error/empty UI states without reload; this contract does not implement the UI.

## GET /api/interviews

Purpose: Interviewer Schedule for C10. Role: interviewer only. No path/body. Optional date query: a real ISO calendar date YYYY-MM-DD, filtered in Vietnam local time by interview start; impossible dates or empty/repeated date -> 400 fields.date. No interviewer/department/user selector or pagination is introduced. Invalid/unknown date is not silently converted to another day. Date omitted means all own Confirmed interviews in the active campaign; sorted by start instant ascending, then interview ID ascending. A syntactically valid date with no matches is an empty result, not 404.

Success 200: {interviews: [InterviewRead]}. Return [] for no assigned Confirmed interviews, before confirmation or in MOCK_MODE=empty. Never return draft times/rooms as placeholders. Count/empty behavior must derive from the authorized relation, not all position-qualified applicants. Errors 400/401/403/500 with the shared shape. For a missing canonical assignment store, positive access is blocked; no fabricated assignments are returned.

## GET /api/interviews/:id

Purpose: direct authorized interview detail. Required opaque non-empty path id; no query/body. Role: assigned interviewer with all resource checks above. Executive obtains interview IDs from its eventual 05 schedule API, not an implicit detail-role expansion here. Success 200 {interview: InterviewRead}; errors 400/401/403/404/500. A single object stays an object in empty mode; no list fallback is invented.

### InterviewRead projection

| Field | Type and meaning |
|---|---|
| id | string; opaque interview ID provided by the schedule adapter |
| applicationId, campaignId, positionId | strings; canonical linked records |
| interviewerId | string; the authenticated assigned interviewer, not a client selector |
| start, end | ISO 8601 timestamps with offset; both from the Confirmed assignment |
| room | exactly {id: string, name: string} |
| applicant | exactly {id: string, name: string, studentId: string}; only the assigned applicant |
| position | exactly {id: string, title: string} |
| assessmentSubmitted | boolean, derived from existence of the unique persisted assessment |

No additional lifecycle enum is introduced: all returned interviews are Confirmed by authorization. start/end allow display of upcoming/completed timing, but POST gating always uses server time. No note, statement, full application dump, assessment content or result is included in this schedule projection. Reading an interview before its end is permitted; writing its assessment is not.

### CV reuse

Read the authorized interview to obtain applicationId, then call GET /api/applications/:id/cv through the single authenticated API helper. Both calls independently enforce Confirmed assignment and token ownership. PDF metadata/content and 401/403/404 semantics remain those in S1; no new CV ID/resource or public URL is added. The server must verify assignment again on the PDF request; merely obtaining an applicationId once does not authorize later access. PDF example responses have no JSON body; the checker tests status only, so binary bytes, headers and rendering still need S3 tests.

## Assessment schema and read access

Assessment has exactly: id (opaque string), interviewId (string), applicationId (string), interviewerId (string), comment (string), scores ({fit: integer|null, communication: integer|null, motivation: integer|null}), recommendation (pass|fail|null), submittedAt (server ISO 8601 timestamp with offset).

The wire format is a selected Son-owned design, not a PO-mandated JSON schema. Identity/linkage/time are always derived from the path, token and canonical assignment, not body fields. Null score/recommendation means not supplied, never an inferred score or decision. There is no averaging/ranking and recommendation is not the Executive's final recruitment result. Comments remain internal to the assigned interviewer and managed Executive after publication.

GET /api/interviews/:id/assessment: assigned interviewer OR managed Executive, no query/body. First authorize the actual Confirmed interview. Success 200 {assessment: Assessment|null}; null means this authorized interview has no assessment yet, not a hidden unauthorized record. Missing interview/application -> 404; existing out-of-scope access or wrong role/applicant -> 403; absent token -> 401; invalid query -> 400; server failure -> 500. Keeping the read on the interview resource avoids an extra assessment lookup/ID endpoint. A missing linked application is generic 404, not a partially redacted assessment.

## POST /api/interviews/:id/assessment

Purpose: create the single assessment for a completed interview. Required opaque path id; no query. Role: assigned interviewer only. Executive and applicant cannot submit on behalf of the interviewer. Content-Type application/json. No edit/delete/overwrite endpoint is defined.

| Body field | Required/type | Validation |
|---|---|---|
| comment | required string | Trim outer whitespace; must not be empty/whitespace-only; preserve internal whitespace. No invented minimum length/word count or scoring rubric, and no arbitrary comment maximum is introduced. |
| scores | optional object | Only fit, communication, motivation keys; each supplied value must be an integer 1 through 5 inclusive. Each metric is optional; do not require the whole set. A supplied null/string/fraction or unknown metric is 400 on scores or scores.<metric>. |
| recommendation | optional string | Exactly pass or fail (display Pass/Fail); other case/values/null are 400. Omission yields null in the read projection, not a default pass/fail. |

Only these three top-level fields are accepted; other fields -> 400 with that field's message. If scores is omitted or an empty object, all three read values are null; if partial, unprovided metrics remain null. Do not turn blanks into zero or fabricate missing values. Wrong JSON media type/malformed JSON -> 400 fields {} with a readable message. Missing comment and whitespace-only comment -> fields.comment. Score 0 or 6 -> fields.scores.<metric>. Unknown recommendation -> fields.recommendation. These details apply before a successful create; all failures leave persisted records unchanged.

Evaluation order (normal mode): authenticate/role -> canonical confirmed assignment/position/application/scope -> parse/validate JSON -> existing-assessment check -> server-time check -> atomic create. A duplicate valid request returns 409 CONFLICT with message "This interview already has an assessment." even if its values match. Do not append/replace a second record, change the first comment, refresh its submittedAt or update screening/final results. Concurrent submissions must enforce uniqueness atomically on interviewId. On conflict, refresh GET .../assessment and the schedule's assessmentSubmitted flag, retaining the entered form until the UI confirms what was saved. No machine reference/header extension is needed because the interview ID is already known.

The server permits initial submission only when authoritative now >= interview end (compare parsed instants, not date strings, start time or browser clock). At the exact end instant the time condition is satisfied. Before end: 409 CONFLICT, message "The interview has not ended yet.". A Confirmed campaign's application/note lock does NOT prohibit this later assessment operation: business BR-14 explicitly allows later assessment/results. An existing unconfirmed interview returns 403 because it is not accessible to the caller. Missing linked application is also 404. A missing/invalid authoritative timestamp must not be treated as permission to submit; return 500 SERVER_ERROR without mutation.

Selected Son-owned lifecycle choice A4: no extra guard prohibits initial assessment solely because results are Published. An assigned interviewer may submit once after interview end, even after publication; this never changes a published final decision. Existing assessments remain private. No editing/deletion is built. PO permits publication with missing assessments and does not explicitly prohibit late initial assessment; this minimal design removes a dependency on 07. It is a design choice, not claimed PO approval.

Success 201 Created {assessment: Assessment}. The persisted row and subsequent read use the same ID/time and nullable fields. The frontend disables repeat submission while waiting and updates from the response without reload. Errors: 400 validation, 401 authentication, 403 role, 403 assignment denial, 404 missing, 409 duplicate/not-ended, 500 unexpected server/time-source failure. Only 400 has fields. No mutation may change A01/A02 screening decisions, application data, note, schedule or final outcomes.

## Authorization matrix

| Caller | Own list | Interview detail | CV reuse | Read assessment | Submit assessment |
|---|---|---|---|---|---|
| Not signed in | 401 | 401 | 401 | 401 | 401 |
| Applicant | 403 | 403 | Own CV only under S1; not an interviewer grant | 403 even after publication | 403 |
| Managed Executive | 403; uses future 05 API | 403; uses future 05 API | Managed campaign under S1 | 200 object/null in managed scope | 403 |
| Assigned Confirmed interviewer, qualified for position | 200 own rows | 200 | 200 own assignment | 200 object/null | 201 if valid/ended/no duplicate, otherwise 400/409 |
| Same-position but unassigned interviewer | 200 own rows only | 403 | 403 | 403 | 403 |
| Other department/position, e.g. int-content -> Communications | 200 own rows only | 403 | 403 | 403 | 403 |

The assigned-row condition is checked per interview. Existing unauthorized/unconfirmed resource -> 403; missing resource -> 404. Empty own list remains 200 with []. A3/D7 follow README without a convention change.

## Time, fixture and shared sequence dependencies

The actual mock clock is 2026-10-20T10:00:00+07:00; campaign interview day is 2026-11-07. The source loads clock.json but current routes do not implement time progression. No interview/schedule/assessment seed exists. Reusing the host date, altering clock.json or introducing a clock mutation endpoint is not authorized here.

Canonical mapping and time preparation are BLOCKED for an actual full 01->07 run until Minh/Anh agree canonical Confirmed state and test-time preparation. Merely confirming a real schedule does not mean all interviews have ended. The S1 suite must start with the October open-intake clock; the S2 success suite below needs a later authoritative fixture. They cannot both succeed against today's single fixed clock.

Proposed assessment fixture F (NOT currently installed): finish S1 with A12 shortlisted and A13 rejected, all nine shortlisted applications reviewed; an approved 05 scenario closes intake and establishes a valid Confirmed schedule covering ALL nine, without overlap. For assessment tests, authoritative in-memory fixture time is 2026-11-07T10:00:00+07:00, before result publication, with no assessments initially. The following IDs/projection values are PROVISIONAL examples for Minh mapping, not a replacement for 05 storage:

| ID | Application | Interviewer | Start-End (UTC+7, 2026-11-07) | Room |
|---|---|---|---|---|
| I01 | A01 | u-int-content | 09:00-09:20 | r-a |
| I02 | A02 | u-int-comms | 09:20-09:40 | r-b |
| I03 | A03 | u-int-content | 09:40-10:00 | r-a |
| I04 | A07 | u-int-content | 10:00-10:20 | r-a |
| I05 | A05 | u-int-comms | 09:00-09:20 | r-b |
| I06 | A04 | u-int-events | 09:00-09:20 | r-c |
| I07 | A06 | u-int-events | 09:20-09:40 | r-c |
| I08 | A08 | u-int-events | 11:00-11:20 | r-c |
| I09 | A12 | u-int-events | 09:40-10:00 | r-c |

Fixture warning: current int-events availability ends at 11:00, while A08 offers only 11:00-12:00. A08 cannot be validly Confirmed under the unchanged seed. Anh must agree a valid availability adjustment (for this proposed fixture, extend it through at least 11:20) before confirmation; do not silently mark an invalid schedule Confirmed. Other example assignments use current offered windows, 20-minute slots, correct position qualification and non-overlapping applicants/interviewers/rooms. A01 and A02 are adjacent, not overlapping.

Execution classification:

- T01-T27 below are parser-readable executable request/answer pairs intended ONLY for future fixture F and implemented S2/S1 routes. They are NOT expected to pass on the current mock. No undeclared preparation API is called. Their order shares one assessment state: create I01 with comment only, reject duplicate, then create I02 with optional scores/recommendation. No S1 screening/application/schedule mutation is made.
- A separate prepared-fixture run using --only 06-assessments.md can exercise them after S3: the checker still discovers sign-in through 01-auth.md but does not perform preceding lifecycle steps or prove full coverage. The fixture MUST be prepared by an approved mock/test setup; --only itself does not prepare anything.
- The eventual full checker run needs an agreed 05->06 fixture/time bridge or another approved single-run demo strategy. No such mechanism exists yet, so full-run compatibility is BLOCKED, not assumed. A separate fixture pass cannot substitute for the final full-sequence check.
- Unconfirmed, empty/error modes, missing linked application and publication cases are separately prepared below, not contradictory expectations inserted into fixture F.

## Examples for fixture F after implementation

### T01 Only assigned Content interviews

```http
GET /api/interviews
Authorization: Bearer {{token:int-content}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"interviews":[{"id":"I01","applicationId":"A01","campaignId":"sab-2026","positionId":"p-content","interviewerId":"u-int-content","start":"2026-11-07T09:00:00+07:00","end":"2026-11-07T09:20:00+07:00","room":{"id":"r-a","name":"Room A (Media Lab)"},"applicant":{"id":"u-studenta","name":"Nguyễn Hoài An","studentId":"24127301"},"position":{"id":"p-content","title":"Content Team Specialist"},"assessmentSubmitted":false},{"id":"I03","applicationId":"A03","campaignId":"sab-2026","positionId":"p-content","interviewerId":"u-int-content","start":"2026-11-07T09:40:00+07:00","end":"2026-11-07T10:00:00+07:00","room":{"id":"r-a","name":"Room A (Media Lab)"},"applicant":{"id":"u-s-ha","name":"Lê Thu Hà","studentId":"24127118"},"position":{"id":"p-content","title":"Content Team Specialist"},"assessmentSubmitted":false},{"id":"I04","applicationId":"A07","campaignId":"sab-2026","positionId":"p-content","interviewerId":"u-int-content","start":"2026-11-07T10:00:00+07:00","end":"2026-11-07T10:20:00+07:00","room":{"id":"r-a","name":"Room A (Media Lab)"},"applicant":{"id":"u-s-linh","name":"Vũ Mai Linh","studentId":"25127033"},"position":{"id":"p-content","title":"Content Team Specialist"},"assessmentSubmitted":false}]}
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
GET /api/interviews/I01
Authorization: Bearer {{token:int-content}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"interview":{"id":"I01","applicationId":"A01","campaignId":"sab-2026","positionId":"p-content","interviewerId":"u-int-content","start":"2026-11-07T09:00:00+07:00","end":"2026-11-07T09:20:00+07:00","room":{"id":"r-a","name":"Room A (Media Lab)"},"applicant":{"id":"u-studenta","name":"Nguyễn Hoài An","studentId":"24127301"},"position":{"id":"p-content","title":"Content Team Specialist"},"assessmentSubmitted":false}}
```

### T06 Content interviewer cannot read Communications interview

```http
GET /api/interviews/I02
Authorization: Bearer {{token:int-content}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error":{"code":"FORBIDDEN","message":"You may not access this resource."}}
```

### T07 Same endpoint does not grant another interviewer access

```http
GET /api/interviews/I03
Authorization: Bearer {{token:int-comms}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error":{"code":"FORBIDDEN","message":"You may not access this resource."}}
```

### T08 Unknown session is indistinguishable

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

### T11 Authorized session has no assessment yet

```http
GET /api/interviews/I01/assessment
Authorization: Bearer {{token:int-content}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"assessment":null}
```

### T12 Missing comment

```http
POST /api/interviews/I01/assessment
Authorization: Bearer {{token:int-content}}
Content-Type: application/json

{}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error":{"code":"VALIDATION_ERROR","message":"Some fields are not valid.","fields":{"comment":"Enter an assessment comment."}}}
```

### T13 Whitespace comment

```http
POST /api/interviews/I01/assessment
Authorization: Bearer {{token:int-content}}
Content-Type: application/json

{"comment":" \t\n "}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error":{"code":"VALIDATION_ERROR","message":"Some fields are not valid.","fields":{"comment":"Enter an assessment comment."}}}
```

### T14 Score below and above allowed range

```http
POST /api/interviews/I01/assessment
Authorization: Bearer {{token:int-content}}
Content-Type: application/json

{"comment":"Useful discussion.","scores":{"fit":0,"communication":6}}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error":{"code":"VALIDATION_ERROR","message":"Some fields are not valid.","fields":{"scores.fit":"Enter an integer from 1 to 5.","scores.communication":"Enter an integer from 1 to 5."}}}
```

### T15 Invalid recommendation

```http
POST /api/interviews/I01/assessment
Authorization: Bearer {{token:int-content}}
Content-Type: application/json

{"comment":"Useful discussion.","recommendation":"maybe"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error":{"code":"VALIDATION_ERROR","message":"Some fields are not valid.","fields":{"recommendation":"Choose pass or fail."}}}
```

### T16 Confirmed interview still has not ended

```http
POST /api/interviews/I04/assessment
Authorization: Bearer {{token:int-content}}
Content-Type: application/json

{"comment":"Useful discussion."}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error":{"code":"CONFLICT","message":"The interview has not ended yet."}}
```

### T17 Submit only required written comment

```http
POST /api/interviews/I01/assessment
Authorization: Bearer {{token:int-content}}
Content-Type: application/json

{"comment":"Clear examples of content work."}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"assessment":{"id":"…","interviewId":"I01","applicationId":"A01","interviewerId":"u-int-content","comment":"Clear examples of content work.","scores":{"fit":null,"communication":null,"motivation":null},"recommendation":null,"submittedAt":"…"}}
```

### T18 Second submission conflicts without overwriting

```http
POST /api/interviews/I01/assessment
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
GET /api/interviews/I01/assessment
Authorization: Bearer {{token:int-content}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"assessment":{"id":"…","interviewId":"I01","applicationId":"A01","interviewerId":"u-int-content","comment":"Clear examples of content work.","scores":{"fit":null,"communication":null,"motivation":null},"recommendation":null,"submittedAt":"…"}}
```

### T20 Managed Executive reads assessment

```http
GET /api/interviews/I01/assessment
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"assessment":{"id":"…","interviewId":"I01","applicationId":"A01","interviewerId":"u-int-content","comment":"Clear examples of content work.","scores":{"fit":null,"communication":null,"motivation":null},"recommendation":null,"submittedAt":"…"}}
```

### T21 Applicant cannot read internal assessment

```http
GET /api/interviews/I01/assessment
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error":{"code":"FORBIDDEN","message":"Your role may not do this."}}
```

### T22 Optional scores and recommendation

```http
POST /api/interviews/I02/assessment
Authorization: Bearer {{token:int-comms}}
Content-Type: application/json

{"comment":"Explained partner communication clearly.","scores":{"fit":1,"communication":3,"motivation":5},"recommendation":"pass"}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"assessment":{"id":"…","interviewId":"I02","applicationId":"A02","interviewerId":"u-int-comms","comment":"Explained partner communication clearly.","scores":{"fit":1,"communication":3,"motivation":5},"recommendation":"pass","submittedAt":"…"}}
```

### T23 Direct Communications assessment URL is denied

```http
GET /api/interviews/I02/assessment
Authorization: Bearer {{token:int-content}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error":{"code":"FORBIDDEN","message":"You may not access this resource."}}
```

### T24 Cannot submit for another interviewer

```http
POST /api/interviews/I02/assessment
Authorization: Bearer {{token:int-content}}
Content-Type: application/json

{"comment":"Not my assigned interview."}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error":{"code":"FORBIDDEN","message":"You may not access this resource."}}
```

### T25 Detail reflects saved assessment without reload

```http
GET /api/interviews/I01
Authorization: Bearer {{token:int-content}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"interview":{"id":"I01","applicationId":"A01","campaignId":"sab-2026","positionId":"p-content","interviewerId":"u-int-content","start":"2026-11-07T09:00:00+07:00","end":"2026-11-07T09:20:00+07:00","room":{"id":"r-a","name":"Room A (Media Lab)"},"applicant":{"id":"u-studenta","name":"Nguyễn Hoài An","studentId":"24127301"},"position":{"id":"p-content","title":"Content Team Specialist"},"assessmentSubmitted":true}}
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

### T27 Executive cannot submit on behalf of interviewer

```http
POST /api/interviews/I01/assessment
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"comment":"Not the assigned interviewer."}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error":{"code":"FORBIDDEN","message":"Your role may not do this."}}
```

## Separately prepared cases

The assessment:null body below represents an authorized GET after publication when no assessment exists yet; an initial POST is still allowed under A4. These text/json examples are not sent in fixture F. They need distinct server state, not guessed endpoints or a mid-run manual intervention hidden from the checker.

- Before confirmation or with no own assignments, GET /api/interviews returns 200 with interviews []; direct reads of an existing unconfirmed/unassigned interview/application get 403; missing resources get 404. In MOCK_MODE=empty the list is also []; a genuine missing relation and an API failure must not be treated as the same state.
- Missing linked application: prepare an inconsistent/inaccessible interview relation in a controlled S3 fixture, then detail/read/submit return generic 404 with no leaked owner and no mutation. POST to /api/interviews/I-missing/assessment with a valid comment has the same 404 under ordinary fixture F.
- At now exactly I03.end (10:00), initial I03 submission is allowed; just before that instant it is 409. This boundary is a separate controlled time case; it does not require changing any on-disk clock in this task.
- With results Published, applicant GET assessment still returns 403 and assigned/managed reads still work; initial POST may return 201 when assigned/ended/valid and unique under A4; duplicates remain 409. No comment becomes public because of publication.
- Error mode returns the common 500 shape for every matched read/write except sign-in. No fake success/null/default assessment is supplied.

```json
{"interviews":[]}
```

```json
{"error":{"code":"NOT_FOUND","message":"The resource was not found."}}
```

```json
{"assessment":null}
```

```json
{"error":{"code":"SERVER_ERROR","message":"The server failed (MOCK_MODE=error)."}}
```

## Decision and dependency register

| ID | Status and evidence | Selected approach / reason | Effect and coordination |
|---|---|---|---|
| A1 assignment and read API | BLOCKED integration; no 05 exists, seed interviewers contains qualification only | PROVISIONAL /api/interviews projection; reuse any equivalent 05 read API once defined, not an alias. Verify actual Confirmed assignment before access. | Minh supplies canonical ID/application/interviewer/time/room/confirmation mapping; no positive assignment is inferred today. |
| A2 uniqueness and private read | RESOLVED business scope/BR-10/section 6 and FRONTEND Q3 | One assigned interviewer and at most one assessment per interview; assigned interviewer and campaign-scoped Executive may read, applicant may not. | Atomic unique interviewId and explicit allowlisted serializers needed in S3; no multi-interviewer model required. |
| A3 out-of-scope errors | RESOLVED; README status table and meeting-plan S2 | 401 missing token, 403 wrong role/user, 404 missing interview/application. | No shared convention change or extra approval needed. |
| A4 time/publication | RESOLVED (Son design); business requires a completed interview, PO permits publication without assessment | now >= end; no editing; no extra Published guard on initial submission. | Actual clock and Confirmed mapping remain Minh integration dependencies; 07 state is not required for POST. |
| A5 fixture F and whole run | BLOCKED full-sequence execution; October clock, missing 05 and S1 final nine shortlisted applications | Proposal: prepare valid full Confirmed fixture and later server time; isolated --only run is useful but not full-run proof. | Minh/Anh agree single-run bridge or another valid full demo strategy. A08 needs int-events availability through 11:20 for the proposed fixture; no data/clock changed here. |
| A6 optional field wire format | RESOLVED (Son design); FRONTEND Q3 | Required trimmed comment, optional integer 1-5 metrics/pass or fail; absent read values null. No arbitrary comment limit or default grade. | Son implements after checkpoint; inform Minh consuming assessments. |
| A7 shared table and CV | BLOCKED registration/transport readiness; README auth only and S1 CV not implemented | Add the four S2 signatures after reconciliation; reuse S1 CV with no duplicate endpoint. | Minh updates the table in the same contract checkpoint; S3 must verify headers/PDF/runtime access. |

Finalization changes only Son-owned contracts. Preserve literal route precedence, canonical assignment/time dependencies and A08 warning. Twelve signatures need common registration; S2 reuses S1 CV without an alias.

## Changes

- 2026-11-21: created S2 assessment/interview read draft with four proposed endpoints, 27 fixture-dependent executable pairs, separate lifecycle cases and explicit assignment/time/registration blockers. No API PASS, cross-owner schema approval, mock/data/clock change or S1 edit is claimed.

- 2026-11-21: finalized design; aligned T06/T07/T09/T23/T24 to README 403/404; removed unrequired Published guard for initial assessment; retained 27 pairs and A08/Confirmed/clock dependencies. No shared-file or runtime change.

- 2026-11-21: reconciled against Minh 047a999 discussion prep; no endpoint collision, no canonical interviewId defined, confirmed/hasAssessment joins specified as dependencies; preserved A08/clock/business-rule concerns. Draft prep publication only, registration pending.
