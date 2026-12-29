# Campaigns — C1 and C3

Owner: Pham Nhut Anh. Original contract: issue #28; PA4 contract checkpoint: issue #94, 2026-12-01. The PA3 mock is implemented; acceptance of a database-backed PA4 server is recorded separately. Sources: business description v1.1 BR-01–04/14; FRONTEND.md Q-02/Q-03; shared API conventions. Resource lists use named keys. Executive paths are retained from prep #27 because PR #52 already calls Close Applications; permission always comes from the token, never the path spelling.

## Endpoints

| Method | Path | Roles | Success |
|---|---|---|---|
| GET | /api/campaigns | anyone | 200 {campaigns: CampaignPublic[]} |
| GET | /api/campaigns/:campaignId | anyone | 200 {campaign: CampaignPublic} |
| GET | /api/executive/campaigns | executive | 200 {now, campaigns: CampaignSummary[]} |
| POST | /api/executive/campaigns | executive | 201 {campaign: CampaignEditable} |
| GET | /api/executive/campaigns/:campaignId | executive | 200 {campaign: CampaignEditable} |
| PUT | /api/executive/campaigns/:campaignId/draft | executive | 200 {campaign: CampaignEditable} |
| POST | /api/executive/campaigns/:campaignId/preview | executive | 200 {campaign: Preview} |
| POST | /api/executive/campaigns/:campaignId/publish | executive | 200 {campaign: CampaignEditable} |
| POST | /api/executive/campaigns/:campaignId/close-applications | executive | 200 {campaign: CampaignPublic} |

A club can run several campaigns. Each has its own positions, setup, applications, schedule and results. There is no multi-club management. The existing endpoints are registered in the coordinator-owned docs/api/README.md and consumed by the PA3 client. Any future endpoint change still needs contract review and consumer coordination before implementation.

## List and create campaigns

`GET /api/executive/campaigns` returns every campaign, drafts included. CampaignSummary = {id,name,status,interviewDate}; name and status are those of the saved working draft when there is one. `now` is the server's authoritative clock, so a new form can start from it. Order: opensAt, then id; `GET /api/campaigns` uses the same order.

`POST /api/executive/campaigns` creates an empty draft with a 20-minute slot length, every room selected, no positions, no offered windows and no interviewers. The campaign is not public until Publish. Body, all required, nothing else accepted:

| Field | Rule |
|---|---|
| club, name | nonblank strings, trimmed |
| opensAt, closesAt | offset timestamps, opensAt < closesAt |
| interviewDate | YYYY-MM-DD, after the acceptance period, not the interview date of another campaign |

Two campaigns never share an interview date (also checked when the setup in 03 is saved: 400 `fields.interviewDate`). So a room, an interviewer or an applicant cannot be booked twice by two campaigns.

Errors: 401, 403, 400 `VALIDATION_ERROR` with `fields`, 500.

```http
POST /api/executive/campaigns
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"club":"Student Activities Board (SAB)","name":" ","opensAt":"2026-11-10T00:00:00+07:00","closesAt":"2026-11-20T23:59:00+07:00","interviewDate":"2026-11-07"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error":{"code":"VALIDATION_ERROR","message":"Some fields are not valid.","fields":{"name":"Enter the campaign name.","interviewDate":"Interview date must be after the acceptance period."}}}
```

## Schemas

CampaignPublic contains id, club, name, status, description, instructions, opensAt, closesAt, interviewDate, slotMinutes, interviewWindows, positions, acceptingApplications and closedEarlyAt. All text/IDs are strings. Public status is published. Timestamp strings carry an explicit timezone offset; interviewDate is a valid YYYY-MM-DD date. slotMinutes is the campaign-wide 15/20/30 value edited through setup. closedEarlyAt is null or an authoritative server timestamp. acceptingApplications is derived: published AND now >= opensAt AND now < closesAt AND no closedEarlyAt AND schedule not confirmed. Use the shared authoritative now(), not browser/host time. A campaign is publicly visible before opening and after closing if published (BR-02); its Apply action reflects acceptance. Public reads never expose an unpublished draft, internal notes, users or application data.

Position = {id,title,shortName,department,quota,description,requirements}. quota is a positive JSON integer in published data. shortName is optional on writes and defaults to title if omitted; it is included on reads. Departments are position labels, not another independently mutable API resource. Existing IDs are stable. A new position omits id; the server generates a unique non-reused ID on persistence. Reordering never changes IDs. Unknown/duplicate existing IDs fail validation rather than reassignment to another position.

InterviewWindow = {id,start,end}; start/end are offset timestamps on interviewDate with start < end. IDs remain stable when applications reference them. Public consumers submit these IDs as windowIds in 04; windows are availability choices, not interview assignment records.

CampaignEditable extends the campaign fields with locks:{configuration,interviewDate,interviewWindows}, each boolean derived from server state. Draft status is draft. Preview has the public display fields but is not a persisted published campaign; status draft and acceptingApplications false. The currently configured slotMinutes is copied into the projection, never supplied by a campaign write.

## Draft, preview and publication semantics

- Read Executive detail returns the saved working draft if present, otherwise a working copy of the single campaign. Public reads always use the last published version.
- PUT draft stores a working configuration, separate from the public version; it does not unpublish the existing campaign, reset submitted applications or create a second campaign. This lets the seeded published campaign demonstrate Draft/Preview/Publish without losing its applications. All working/public versions share the same campaign/position identity. Working drafts store campaign content/positions only; setup fields in responses are always joined from the authoritative setup as described below.
- Draft allows missing/blank required text, null dates and an empty positions list. Supplied fields must still have the correct structure/types; a supplied non-null date must be valid; a supplied quota must be a positive integer or null. It is not valid to preserve malformed timestamps or a fractional quota as a successful draft.
- Preview consumes the current form payload without saving it. It permits the same incompleteness as Draft and displays blanks as such. It must not mutate public/draft state, allocate persistent IDs, publish or accept applications. Unsaved new rows may omit ID in Preview; React row keys remain frontend-local.
- Publish consumes and validates the full payload, atomically updates the public configuration and working copy, and returns the saved campaign with published status. Failed publication leaves both unchanged. Republishing valid edits is supported while applications are accepted, subject to locks; no automatic reopening after an early close is supported here.
- InterviewDate/windows in a campaign write are read-only snapshot assertions, not setters. Only the C4 setup operation owns these values. After the first application they are also locked by Q-03; equal preserved values are allowed. Existing positions with applications cannot be omitted or change identity (BR-04). Confirmed configuration is read-only. After acceptance has ended, writes to campaign configuration return 409; interview setup availability repair is governed separately by 03.
- UI must preserve user input after errors and update from the canonical save response. Preview must not be implemented by a public read that silently ignores unsaved form changes.

## One authoritative setup and stale campaign forms

The authoritative setup is the current persisted configuration owned by `03-interview-setup.md`: interviewDate, interviewWindows, slotMinutes, roomIds and assignments. There is one setup per campaign, not independent setup copies in the public version, a C3 draft and a C4 form. The A3 implementation must define one canonical storage/adaptor and make both 02 and 03 read it. Never fall back to a stale working-draft copy when projecting public/Executive/Preview data.

For backward compatibility with the complete C3 payload already specified here, interviewDate and interviewWindows remain required in Draft/Preview/Publish requests, but only as assertions of the setup snapshot the form last read. They are never written by these endpoints, even before the first application. C3 displays these fields read-only and directs setup changes to C4. Initial creation configures setup through C4 before Publish; Draft may be incomplete only when its assertions match the equally unconfigured canonical setup (null date/empty windows). A missing assertion is 400. Unknown top-level fields still follow the existing validation rules.

After authentication, campaign/state locks and field validation, compare the snapshot with the CURRENT canonical setup in the same atomic operation as any draft save/publication. Compare interviewDate exactly and the window set by stable id and parsed start/end instants; array order or equivalent timezone notation alone is not a change. Changed window IDs, added/removed windows or changed start/end instants make it stale. With existing applications the Q-03 conflict message takes precedence, preserving the locked-date example below. Before any application, mismatched assertions return 409 CONFLICT with message "The interview setup changed. Reload it before saving or publishing the campaign.". No fields member, no partial content save, no setup overwrite, no change to public state. Apply the SAME rule to Draft, Preview and Publish, not just the final publication.

On 409 the UI keeps campaign text/position edits, reloads canonical setup, shows the newly loaded read-only values, and asks the user to retry; it does not replace the whole form and lose input or silently submit with substituted assertions. All GET/Preview projections join current canonical setup. Publication updates only campaign-owned content/positions; date/windows/slot always come from the latest setup. A C4 save can therefore immediately update the displayed setup on an already-published campaign without republishing stale content. It still obeys date/window locks and validates compatibility with the campaign timeline. Publishing a closesAt incompatible with the current interviewDate is 400, not an implicit setup move.

This content-equality rule needs no new version field, clock-control endpoint or client-owned lifecycle flag. It prevents the exact C3 -> C4 -> stale Publish overwrite identified in Minh's review. A change back to the same setup content is compatible because the effective IDs/times are identical.

## Position catalogue and setup references

C4 validates positionIds against the current published position catalogue when a published version exists; it does not select rows that exist only in an unpublished C3 working draft or Preview. C4 loads that catalogue from GET /api/campaigns/:campaignId. A new position in a published campaign must first be saved and published in C3, then assigned in C4. Before the first publication only, the catalogue is the persisted Executive working draft, read from GET /api/executive/campaigns/:campaignId; save the new row to allocate its stable ID before assigning it. Preview-only rows never belong to the catalogue. Do not merge published and draft catalogues or accept an arbitrary client-provided ID.

Before replacing a catalogue, check every current C4 assignments[].positionIds reference atomically. Publish that omits a referenced position returns 409 CONFLICT with message "A position is assigned to an interviewer. Remove its assignment in Interview Setup before deleting it." and no fields member. Preserve the complete published campaign, working draft, setup and applications. C3 cannot remove assignments as a side effect: clear the reference through C4 first, then retry publication explicitly. This applies even when the position has zero applications. Application-backed deletion remains prohibited independently; clearing an interviewer assignment never permits deleting a position with applications.

Saving a draft of an already-published campaign does not replace its published catalogue, so it may stage deletion of an assigned position with no applications; Preview may show that staged content without mutation. Publish is where the assignment-reference conflict is enforced. Before first publication, PUT draft itself replaces the catalogue, so the same reference guard applies there. Preview never replaces a catalogue. Existing application-deletion locks and Confirmed/closed locks still apply to every operation as specified above. A stale setup assertion is checked before this reference guard; when both are current, an application-backed deletion conflict takes precedence over the assignment-only conflict. The guards and write form one atomic operation, so a concurrent C4 assignment cannot leave a dangling position ID.

## Write body and validation

Draft/Preview/Publish use the same object: club,name,description,instructions,opensAt,closesAt,interviewDate,interviewWindows,positions. All nine keys are present; null dates and incomplete text are allowed only for Draft/Preview as above. Do not send id/status/slotMinutes/locks/acceptingApplications/closedEarlyAt. Unknown top-level fields return 400. No arbitrary text-length maximum is added. Trim surrounding text; preserve internal whitespace. A blank required Publish field is invalid.

Publish requires nonblank club/name/description/instructions, valid opensAt < closesAt, interviewDate after the acceptance period, at least one offered interview window and at least one position. Windows lie within interviewDate and do not overlap; adjacent windows are allowed. Position title/department/description/requirements are required, and quota is a positive JSON integer. Exactly quota 1 is valid. A date-only closing input is converted by the form to midnight at the START of the following day in UTC+7; the API accepts offset timestamps. The existing explicit 23:59 seed is not silently reinterpreted. Compare instants, not display strings.

Validation collects all invalid fields into error.fields. Indexed keys match submitted order, e.g. positions[1].quota; failures cause no partial mutation. Quota plans recruitment and never caps application submissions (BR-03).

### Common errors and precedence

1. Authenticate protected endpoints: 401 UNAUTHENTICATED; wrong role 403 FORBIDDEN.
2. Resolve campaign: 404 NOT_FOUND. Public detail of an unpublished campaign is also 404; the collection excludes drafts.
3. Confirmed/closed state locks: 409 CONFLICT before mutation.
4. Parse JSON: malformed JSON, non-object or wrong media type -> 400 VALIDATION_ERROR with fields:{} and readable message.
5. Field validation -> 400 with indexed fields. Then validate first-application/deletion locks -> 409. No partial update.
6. Unexpected server failure -> 500 SERVER_ERROR. In mock error mode, the shared matched-route 500 override applies before route validation (except sign-in).

Error body is exactly the shared {error:{code,message,fields?}}; only 400 carries fields. Collection empty mode returns {campaigns:[]}; a permitted single campaign remains an object but nested lists become [] according to the shared mock convention. Protected read in error mode returns the common 500.

### Close Applications

POST close-applications accepts no body or {}. It requires Executive and a published campaign. Unknown input fields are 400. If currently accepting, set closedEarlyAt=now() and return acceptingApplications=false, preserving configured closesAt and all existing applications. Before opening/draft -> 409; naturally closed or already closed early -> 200 without changing the original timestamp; confirmed -> 409. No reopen endpoint. This is an explicit user action; UI asks confirmation and does not trigger it merely by reading a page.

The successful Close example is executed in 05-schedule.md AFTER 04's successful application examples, following the integration change proposed in PR #52. Do not add a successful early Close in 02: all files run on ONE mock, so doing so would invalidate file 04. This is the integrated PA3 placement and supersedes the older placement sentence in issue #28. 02 includes unauthorized/invalid close examples that do not close the campaign; 05 covers the successful endpoint and read-only lifecycle errors.

## PA4 persistence and fresh-seed boundary

The wire contract stays the same when moving from the PA3 in-memory mock to the PA4 Express server. Minh owns the database schema, seed, authentication and clock configuration (#115); this file does not prescribe SQL column names or add a reset/clock-control endpoint. Public campaign content, the independent saved working draft, stable position identities and the canonical setup must survive a server restart without reseeding. Preview remains non-persistent. A failed save/publication must preserve both saved versions and setup, including when requests run concurrently.

For this file's standalone sequence, start from the published `sab-2026` scenario with its existing position/window IDs, an open intake according to the shared server clock, existing applications that activate the date/window locks, and an unconfirmed schedule. The sequence saves its own working draft and performs its own valid publication; it does not depend on running 03 or any other resource sequence first. `{{token:exec}}` is resolved through the checker's existing authentication bootstrap. Tokens come from the target server's sign-in response; the PA3 mock's token spelling is not a PA4 JWT specification.

The added PA4 `studentB` application does not require renumbering examples here: this file neither creates an application nor asserts a newly allocated application ID. Keep the established campaign, position and window identities. Confirm these preconditions against the actual #115 seed before claiming PA4 backend acceptance; a passing PA3 mock check is only the contract baseline.

## Executable examples

Run in file order on a fresh normal mock, independently of other resource sequences. Ellipsis wildcards are used only in expected responses. The existing published seed retains its exact position/window IDs and dates through the normal sequence. Additional fresh-state boundaries are listed after the sequence. For the PA4 backend, reseed before this file and verify the preconditions above.

### 01 Public collection

```http
GET /api/campaigns
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"campaigns": [{"id":"sab-2026","status":"published","acceptingApplications":true, …}]}
```
### Every campaign, for the executive

```http
GET /api/executive/campaigns
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"now":"2026-10-20T10:00:00+07:00","campaigns":[{"id":"sab-2026","name":"SAB Recruitment 2026","status":"published","interviewDate":"2026-11-07"}]}
```

### 02 Public detail

```http
GET /api/campaigns/sab-2026
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"campaign":{"id":"sab-2026","closedEarlyAt":null,"acceptingApplications":true, …}}
```
### 03 Executive detail

```http
GET /api/executive/campaigns/sab-2026
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"campaign":{"id":"sab-2026","locks":{"configuration":false,"interviewDate":true,"interviewWindows":true}, …}}
```
### 04 Save working draft

```http
PUT /api/executive/campaigns/sab-2026/draft
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"club": "Student Activities Board (SAB)", "name": "SAB Recruitment 2026", "description": "Join our student community and help organize creative campus events, lead multimedia storytelling, and foster campus life across university cohorts.", "instructions": "Fill in your student information, attach your CV as a PDF (max 5 MB), write a motivation statement (max 300 words), and choose the interview time slots you can attend. Submit one application for each position you apply for.", "opensAt": "2026-09-15T00:00:00+07:00", "closesAt": "2026-10-30T23:59:00+07:00", "interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "positions": [{"id": "p-content", "title": "Content Team Specialist", "shortName": "Content", "department": "Media & Communications", "quota": 3, "description": "Write engaging social media posts, press copy, and campaign narratives.", "requirements": "Strong copywriting skills, familiarity with university channels, creative storytelling"}, {"id": "p-comms", "title": "Communications Officer", "shortName": "Communications", "department": "External Relations", "quota": 2, "description": "Handle announcements, partner outreach and replies on the club’s channels.", "requirements": "Clear written and spoken communication, quick replies, teamwork with other clubs and sponsors"}, {"id": "p-events", "title": "Event Operations Coordinator", "shortName": "Event Operations", "department": "Logistics & Planning", "quota": 5, "description": "Support on-ground logistics, venue booking coordination, and stage management during events.", "requirements": "Teamwork, problem-solving under pressure, on-site event coordination experience"}]}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"campaign":{"id":"sab-2026","status":"draft", …}}
```
### 05 Preview without persistence

```http
POST /api/executive/campaigns/sab-2026/preview
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"club": "Student Activities Board (SAB)", "name": "SAB Recruitment 2026", "description": "Join our student community and help organize creative campus events, lead multimedia storytelling, and foster campus life across university cohorts.", "instructions": "Fill in your student information, attach your CV as a PDF (max 5 MB), write a motivation statement (max 300 words), and choose the interview time slots you can attend. Submit one application for each position you apply for.", "opensAt": "2026-09-15T00:00:00+07:00", "closesAt": "2026-10-30T23:59:00+07:00", "interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "positions": [{"id": "p-content", "title": "Content Team Specialist", "shortName": "Content", "department": "Media & Communications", "quota": 3, "description": "Write engaging social media posts, press copy, and campaign narratives.", "requirements": "Strong copywriting skills, familiarity with university channels, creative storytelling"}, {"id": "p-comms", "title": "Communications Officer", "shortName": "Communications", "department": "External Relations", "quota": 2, "description": "Handle announcements, partner outreach and replies on the club’s channels.", "requirements": "Clear written and spoken communication, quick replies, teamwork with other clubs and sponsors"}, {"id": "p-events", "title": "Event Operations Coordinator", "shortName": "Event Operations", "department": "Logistics & Planning", "quota": 5, "description": "Support on-ground logistics, venue booking coordination, and stage management during events.", "requirements": "Teamwork, problem-solving under pressure, on-site event coordination experience"}]}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"campaign":{"id":"sab-2026","status":"draft","acceptingApplications":false, …}}
```
### 06 Publish valid configuration

```http
POST /api/executive/campaigns/sab-2026/publish
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"club": "Student Activities Board (SAB)", "name": "SAB Recruitment 2026", "description": "Join our student community and help organize creative campus events, lead multimedia storytelling, and foster campus life across university cohorts.", "instructions": "Fill in your student information, attach your CV as a PDF (max 5 MB), write a motivation statement (max 300 words), and choose the interview time slots you can attend. Submit one application for each position you apply for.", "opensAt": "2026-09-15T00:00:00+07:00", "closesAt": "2026-10-30T23:59:00+07:00", "interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "positions": [{"id": "p-content", "title": "Content Team Specialist", "shortName": "Content", "department": "Media & Communications", "quota": 3, "description": "Write engaging social media posts, press copy, and campaign narratives.", "requirements": "Strong copywriting skills, familiarity with university channels, creative storytelling"}, {"id": "p-comms", "title": "Communications Officer", "shortName": "Communications", "department": "External Relations", "quota": 2, "description": "Handle announcements, partner outreach and replies on the club’s channels.", "requirements": "Clear written and spoken communication, quick replies, teamwork with other clubs and sponsors"}, {"id": "p-events", "title": "Event Operations Coordinator", "shortName": "Event Operations", "department": "Logistics & Planning", "quota": 5, "description": "Support on-ground logistics, venue booking coordination, and stage management during events.", "requirements": "Teamwork, problem-solving under pressure, on-site event coordination experience"}]}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"campaign":{"id":"sab-2026","status":"published","acceptingApplications":true, …}}
```
### 07 Collect required-field and quota errors

```http
POST /api/executive/campaigns/sab-2026/publish
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"club": "Student Activities Board (SAB)", "name": " ", "description": "Join our student community and help organize creative campus events, lead multimedia storytelling, and foster campus life across university cohorts.", "instructions": "Fill in your student information, attach your CV as a PDF (max 5 MB), write a motivation statement (max 300 words), and choose the interview time slots you can attend. Submit one application for each position you apply for.", "opensAt": "2026-09-15T00:00:00+07:00", "closesAt": "2026-10-30T23:59:00+07:00", "interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "positions": [{"id": "p-content", "title": "Content Team Specialist", "shortName": "Content", "department": "Media & Communications", "quota": 3, "description": "Write engaging social media posts, press copy, and campaign narratives.", "requirements": "Strong copywriting skills, familiarity with university channels, creative storytelling"}, {"id": "p-comms", "title": "Communications Officer", "shortName": "Communications", "department": "External Relations", "quota": 0, "description": "Handle announcements, partner outreach and replies on the club’s channels.", "requirements": "Clear written and spoken communication, quick replies, teamwork with other clubs and sponsors"}, {"id": "p-events", "title": "Event Operations Coordinator", "shortName": "Event Operations", "department": "Logistics & Planning", "quota": 5, "description": "Support on-ground logistics, venue booking coordination, and stage management during events.", "requirements": "Teamwork, problem-solving under pressure, on-site event coordination experience"}]}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Some fields are not valid.", "fields": {"name": "Enter the campaign name.", "positions[1].quota": "Enter a positive whole-number quota."}}}
```
### 08 Equal opening/closing instants

```http
POST /api/executive/campaigns/sab-2026/publish
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"club": "Student Activities Board (SAB)", "name": "SAB Recruitment 2026", "description": "Join our student community and help organize creative campus events, lead multimedia storytelling, and foster campus life across university cohorts.", "instructions": "Fill in your student information, attach your CV as a PDF (max 5 MB), write a motivation statement (max 300 words), and choose the interview time slots you can attend. Submit one application for each position you apply for.", "opensAt": "2026-10-30T23:59:00+07:00", "closesAt": "2026-10-30T23:59:00+07:00", "interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "positions": [{"id": "p-content", "title": "Content Team Specialist", "shortName": "Content", "department": "Media & Communications", "quota": 3, "description": "Write engaging social media posts, press copy, and campaign narratives.", "requirements": "Strong copywriting skills, familiarity with university channels, creative storytelling"}, {"id": "p-comms", "title": "Communications Officer", "shortName": "Communications", "department": "External Relations", "quota": 2, "description": "Handle announcements, partner outreach and replies on the club’s channels.", "requirements": "Clear written and spoken communication, quick replies, teamwork with other clubs and sponsors"}, {"id": "p-events", "title": "Event Operations Coordinator", "shortName": "Event Operations", "department": "Logistics & Planning", "quota": 5, "description": "Support on-ground logistics, venue booking coordination, and stage management during events.", "requirements": "Teamwork, problem-solving under pressure, on-site event coordination experience"}]}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Some fields are not valid.", "fields": {"closesAt": "Closing must be after opening."}}}
```
### 09 No positions

```http
POST /api/executive/campaigns/sab-2026/publish
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"club": "Student Activities Board (SAB)", "name": "SAB Recruitment 2026", "description": "Join our student community and help organize creative campus events, lead multimedia storytelling, and foster campus life across university cohorts.", "instructions": "Fill in your student information, attach your CV as a PDF (max 5 MB), write a motivation statement (max 300 words), and choose the interview time slots you can attend. Submit one application for each position you apply for.", "opensAt": "2026-09-15T00:00:00+07:00", "closesAt": "2026-10-30T23:59:00+07:00", "interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "positions": []}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Some fields are not valid.", "fields": {"positions": "Add at least one position."}}}
```
### 10 Authentication or role denied

```http
GET /api/executive/campaigns/sab-2026
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHENTICATED", "message": "Sign in first."}}
```
### 11 Authentication or role denied

```http
PUT /api/executive/campaigns/sab-2026/draft
Authorization: Bearer {{token:studentA}}
Content-Type: application/json

{"club": "Student Activities Board (SAB)", "name": "SAB Recruitment 2026", "description": "Join our student community and help organize creative campus events, lead multimedia storytelling, and foster campus life across university cohorts.", "instructions": "Fill in your student information, attach your CV as a PDF (max 5 MB), write a motivation statement (max 300 words), and choose the interview time slots you can attend. Submit one application for each position you apply for.", "opensAt": "2026-09-15T00:00:00+07:00", "closesAt": "2026-10-30T23:59:00+07:00", "interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "positions": [{"id": "p-content", "title": "Content Team Specialist", "shortName": "Content", "department": "Media & Communications", "quota": 3, "description": "Write engaging social media posts, press copy, and campaign narratives.", "requirements": "Strong copywriting skills, familiarity with university channels, creative storytelling"}, {"id": "p-comms", "title": "Communications Officer", "shortName": "Communications", "department": "External Relations", "quota": 2, "description": "Handle announcements, partner outreach and replies on the club’s channels.", "requirements": "Clear written and spoken communication, quick replies, teamwork with other clubs and sponsors"}, {"id": "p-events", "title": "Event Operations Coordinator", "shortName": "Event Operations", "department": "Logistics & Planning", "quota": 5, "description": "Support on-ground logistics, venue booking coordination, and stage management during events.", "requirements": "Teamwork, problem-solving under pressure, on-site event coordination experience"}]}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Your role may not do this."}}
```
### 12 Authentication or role denied

```http
POST /api/executive/campaigns/sab-2026/preview
Authorization: Bearer {{token:int-content}}
Content-Type: application/json

{"club": "Student Activities Board (SAB)", "name": "SAB Recruitment 2026", "description": "Join our student community and help organize creative campus events, lead multimedia storytelling, and foster campus life across university cohorts.", "instructions": "Fill in your student information, attach your CV as a PDF (max 5 MB), write a motivation statement (max 300 words), and choose the interview time slots you can attend. Submit one application for each position you apply for.", "opensAt": "2026-09-15T00:00:00+07:00", "closesAt": "2026-10-30T23:59:00+07:00", "interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "positions": [{"id": "p-content", "title": "Content Team Specialist", "shortName": "Content", "department": "Media & Communications", "quota": 3, "description": "Write engaging social media posts, press copy, and campaign narratives.", "requirements": "Strong copywriting skills, familiarity with university channels, creative storytelling"}, {"id": "p-comms", "title": "Communications Officer", "shortName": "Communications", "department": "External Relations", "quota": 2, "description": "Handle announcements, partner outreach and replies on the club’s channels.", "requirements": "Clear written and spoken communication, quick replies, teamwork with other clubs and sponsors"}, {"id": "p-events", "title": "Event Operations Coordinator", "shortName": "Event Operations", "department": "Logistics & Planning", "quota": 5, "description": "Support on-ground logistics, venue booking coordination, and stage management during events.", "requirements": "Teamwork, problem-solving under pressure, on-site event coordination experience"}]}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Your role may not do this."}}
```
### 13 Authentication or role denied

```http
POST /api/executive/campaigns/sab-2026/publish
Content-Type: application/json

{"club": "Student Activities Board (SAB)", "name": "SAB Recruitment 2026", "description": "Join our student community and help organize creative campus events, lead multimedia storytelling, and foster campus life across university cohorts.", "instructions": "Fill in your student information, attach your CV as a PDF (max 5 MB), write a motivation statement (max 300 words), and choose the interview time slots you can attend. Submit one application for each position you apply for.", "opensAt": "2026-09-15T00:00:00+07:00", "closesAt": "2026-10-30T23:59:00+07:00", "interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "positions": [{"id": "p-content", "title": "Content Team Specialist", "shortName": "Content", "department": "Media & Communications", "quota": 3, "description": "Write engaging social media posts, press copy, and campaign narratives.", "requirements": "Strong copywriting skills, familiarity with university channels, creative storytelling"}, {"id": "p-comms", "title": "Communications Officer", "shortName": "Communications", "department": "External Relations", "quota": 2, "description": "Handle announcements, partner outreach and replies on the club’s channels.", "requirements": "Clear written and spoken communication, quick replies, teamwork with other clubs and sponsors"}, {"id": "p-events", "title": "Event Operations Coordinator", "shortName": "Event Operations", "department": "Logistics & Planning", "quota": 5, "description": "Support on-ground logistics, venue booking coordination, and stage management during events.", "requirements": "Teamwork, problem-solving under pressure, on-site event coordination experience"}]}
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHENTICATED", "message": "Sign in first."}}
```
### 14 Authentication or role denied

```http
POST /api/executive/campaigns/sab-2026/close-applications
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Your role may not do this."}}
```
### 15 Public unknown campaign

```http
GET /api/campaigns/missing
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "No published campaign missing."}}
```
### 16 Executive unknown campaign

```http
GET /api/executive/campaigns/missing
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "No campaign missing."}}
```
### 17 Preserve positions with applications

```http
POST /api/executive/campaigns/sab-2026/publish
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"club": "Student Activities Board (SAB)", "name": "SAB Recruitment 2026", "description": "Join our student community and help organize creative campus events, lead multimedia storytelling, and foster campus life across university cohorts.", "instructions": "Fill in your student information, attach your CV as a PDF (max 5 MB), write a motivation statement (max 300 words), and choose the interview time slots you can attend. Submit one application for each position you apply for.", "opensAt": "2026-09-15T00:00:00+07:00", "closesAt": "2026-10-30T23:59:00+07:00", "interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "positions": [{"id": "p-comms", "title": "Communications Officer", "shortName": "Communications", "department": "External Relations", "quota": 2, "description": "Handle announcements, partner outreach and replies on the club’s channels.", "requirements": "Clear written and spoken communication, quick replies, teamwork with other clubs and sponsors"}, {"id": "p-events", "title": "Event Operations Coordinator", "shortName": "Event Operations", "department": "Logistics & Planning", "quota": 5, "description": "Support on-ground logistics, venue booking coordination, and stage management during events.", "requirements": "Teamwork, problem-solving under pressure, on-site event coordination experience"}]}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CONFLICT", "message": "Position p-content has applications and cannot be removed."}}
```
### 18 Preserve locked interview date

```http
POST /api/executive/campaigns/sab-2026/publish
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"club": "Student Activities Board (SAB)", "name": "SAB Recruitment 2026", "description": "Join our student community and help organize creative campus events, lead multimedia storytelling, and foster campus life across university cohorts.", "instructions": "Fill in your student information, attach your CV as a PDF (max 5 MB), write a motivation statement (max 300 words), and choose the interview time slots you can attend. Submit one application for each position you apply for.", "opensAt": "2026-09-15T00:00:00+07:00", "closesAt": "2026-10-30T23:59:00+07:00", "interviewDate": "2026-11-08", "interviewWindows": [{"id": "w-0900", "start": "2026-11-08T09:00:00+07:00", "end": "2026-11-08T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-08T09:20:00+07:00", "end": "2026-11-08T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-08T09:40:00+07:00", "end": "2026-11-08T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-08T10:00:00+07:00", "end": "2026-11-08T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-08T10:20:00+07:00", "end": "2026-11-08T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-08T10:40:00+07:00", "end": "2026-11-08T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-08T11:00:00+07:00", "end": "2026-11-08T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-08T11:20:00+07:00", "end": "2026-11-08T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-08T11:40:00+07:00", "end": "2026-11-08T12:00:00+07:00"}], "positions": [{"id": "p-content", "title": "Content Team Specialist", "shortName": "Content", "department": "Media & Communications", "quota": 3, "description": "Write engaging social media posts, press copy, and campaign narratives.", "requirements": "Strong copywriting skills, familiarity with university channels, creative storytelling"}, {"id": "p-comms", "title": "Communications Officer", "shortName": "Communications", "department": "External Relations", "quota": 2, "description": "Handle announcements, partner outreach and replies on the club’s channels.", "requirements": "Clear written and spoken communication, quick replies, teamwork with other clubs and sponsors"}, {"id": "p-events", "title": "Event Operations Coordinator", "shortName": "Event Operations", "department": "Logistics & Planning", "quota": 5, "description": "Support on-ground logistics, venue booking coordination, and stage management during events.", "requirements": "Teamwork, problem-solving under pressure, on-site event coordination experience"}]}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CONFLICT", "message": "The interview date and offered windows are locked after the first application."}}
```
### 19 Fractional quota

```http
POST /api/executive/campaigns/sab-2026/publish
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"club": "Student Activities Board (SAB)", "name": "SAB Recruitment 2026", "description": "Join our student community and help organize creative campus events, lead multimedia storytelling, and foster campus life across university cohorts.", "instructions": "Fill in your student information, attach your CV as a PDF (max 5 MB), write a motivation statement (max 300 words), and choose the interview time slots you can attend. Submit one application for each position you apply for.", "opensAt": "2026-09-15T00:00:00+07:00", "closesAt": "2026-10-30T23:59:00+07:00", "interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "positions": [{"id": "p-content", "title": "Content Team Specialist", "shortName": "Content", "department": "Media & Communications", "quota": 3, "description": "Write engaging social media posts, press copy, and campaign narratives.", "requirements": "Strong copywriting skills, familiarity with university channels, creative storytelling"}, {"id": "p-comms", "title": "Communications Officer", "shortName": "Communications", "department": "External Relations", "quota": 1.5, "description": "Handle announcements, partner outreach and replies on the club’s channels.", "requirements": "Clear written and spoken communication, quick replies, teamwork with other clubs and sponsors"}, {"id": "p-events", "title": "Event Operations Coordinator", "shortName": "Event Operations", "department": "Logistics & Planning", "quota": 5, "description": "Support on-ground logistics, venue booking coordination, and stage management during events.", "requirements": "Teamwork, problem-solving under pressure, on-site event coordination experience"}]}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Some fields are not valid.", "fields": {"positions[1].quota": "Enter a positive whole-number quota."}}}
```
### 20 Invalid write object

```http
PUT /api/executive/campaigns/sab-2026/draft
Authorization: Bearer {{token:exec}}
Content-Type: application/json

[]
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Send a JSON object.", "fields": {}}}
```
### 21 Unknown close field does not mutate

```http
POST /api/executive/campaigns/sab-2026/close-applications
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"reopen": true}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Some fields are not valid.", "fields": {"reopen": "This field is not accepted."}}}
```

### 22 Quota must be a positive integer

```http
POST /api/executive/campaigns/sab-2026/publish
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"club": "Student Activities Board (SAB)", "name": "SAB Recruitment 2026", "description": "Join our student community and help organize creative campus events, lead multimedia storytelling, and foster campus life across university cohorts.", "instructions": "Fill in your student information, attach your CV as a PDF (max 5 MB), write a motivation statement (max 300 words), and choose the interview time slots you can attend. Submit one application for each position you apply for.", "opensAt": "2026-09-15T00:00:00+07:00", "closesAt": "2026-10-30T23:59:00+07:00", "interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "positions": [{"id": "p-content", "title": "Content Team Specialist", "shortName": "Content", "department": "Media & Communications", "quota": -1, "description": "Write engaging social media posts, press copy, and campaign narratives.", "requirements": "Strong copywriting skills, familiarity with university channels, creative storytelling"}, {"id": "p-comms", "title": "Communications Officer", "shortName": "Communications", "department": "External Relations", "quota": 2, "description": "Handle announcements, partner outreach and replies on the club’s channels.", "requirements": "Clear written and spoken communication, quick replies, teamwork with other clubs and sponsors"}, {"id": "p-events", "title": "Event Operations Coordinator", "shortName": "Event Operations", "department": "Logistics & Planning", "quota": 5, "description": "Support on-ground logistics, venue booking coordination, and stage management during events.", "requirements": "Teamwork, problem-solving under pressure, on-site event coordination experience"}]}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Some fields are not valid.", "fields": {"positions[0].quota": "Enter a positive whole-number quota."}}}
```
### 23 Quota must be a positive integer

```http
POST /api/executive/campaigns/sab-2026/publish
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"club": "Student Activities Board (SAB)", "name": "SAB Recruitment 2026", "description": "Join our student community and help organize creative campus events, lead multimedia storytelling, and foster campus life across university cohorts.", "instructions": "Fill in your student information, attach your CV as a PDF (max 5 MB), write a motivation statement (max 300 words), and choose the interview time slots you can attend. Submit one application for each position you apply for.", "opensAt": "2026-09-15T00:00:00+07:00", "closesAt": "2026-10-30T23:59:00+07:00", "interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "positions": [{"id": "p-content", "title": "Content Team Specialist", "shortName": "Content", "department": "Media & Communications", "quota": "3", "description": "Write engaging social media posts, press copy, and campaign narratives.", "requirements": "Strong copywriting skills, familiarity with university channels, creative storytelling"}, {"id": "p-comms", "title": "Communications Officer", "shortName": "Communications", "department": "External Relations", "quota": 2, "description": "Handle announcements, partner outreach and replies on the club’s channels.", "requirements": "Clear written and spoken communication, quick replies, teamwork with other clubs and sponsors"}, {"id": "p-events", "title": "Event Operations Coordinator", "shortName": "Event Operations", "department": "Logistics & Planning", "quota": 5, "description": "Support on-ground logistics, venue booking coordination, and stage management during events.", "requirements": "Teamwork, problem-solving under pressure, on-site event coordination experience"}]}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Some fields are not valid.", "fields": {"positions[0].quota": "Enter a positive whole-number quota."}}}
```
### 24 Quota must be a positive integer

```http
POST /api/executive/campaigns/sab-2026/publish
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"club": "Student Activities Board (SAB)", "name": "SAB Recruitment 2026", "description": "Join our student community and help organize creative campus events, lead multimedia storytelling, and foster campus life across university cohorts.", "instructions": "Fill in your student information, attach your CV as a PDF (max 5 MB), write a motivation statement (max 300 words), and choose the interview time slots you can attend. Submit one application for each position you apply for.", "opensAt": "2026-09-15T00:00:00+07:00", "closesAt": "2026-10-30T23:59:00+07:00", "interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "positions": [{"id": "p-content", "title": "Content Team Specialist", "shortName": "Content", "department": "Media & Communications", "quota": null, "description": "Write engaging social media posts, press copy, and campaign narratives.", "requirements": "Strong copywriting skills, familiarity with university channels, creative storytelling"}, {"id": "p-comms", "title": "Communications Officer", "shortName": "Communications", "department": "External Relations", "quota": 2, "description": "Handle announcements, partner outreach and replies on the club’s channels.", "requirements": "Clear written and spoken communication, quick replies, teamwork with other clubs and sponsors"}, {"id": "p-events", "title": "Event Operations Coordinator", "shortName": "Event Operations", "department": "Logistics & Planning", "quota": 5, "description": "Support on-ground logistics, venue booking coordination, and stage management during events.", "requirements": "Teamwork, problem-solving under pressure, on-site event coordination experience"}]}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Some fields are not valid.", "fields": {"positions[0].quota": "Enter a positive whole-number quota."}}}
```
### 25 Required position description

```http
POST /api/executive/campaigns/sab-2026/publish
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"club": "Student Activities Board (SAB)", "name": "SAB Recruitment 2026", "description": "Join our student community and help organize creative campus events, lead multimedia storytelling, and foster campus life across university cohorts.", "instructions": "Fill in your student information, attach your CV as a PDF (max 5 MB), write a motivation statement (max 300 words), and choose the interview time slots you can attend. Submit one application for each position you apply for.", "opensAt": "2026-09-15T00:00:00+07:00", "closesAt": "2026-10-30T23:59:00+07:00", "interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "positions": [{"id": "p-content", "title": "Content Team Specialist", "shortName": "Content", "department": "Media & Communications", "quota": 3, "description": " ", "requirements": "Strong copywriting skills, familiarity with university channels, creative storytelling"}, {"id": "p-comms", "title": "Communications Officer", "shortName": "Communications", "department": "External Relations", "quota": 2, "description": "Handle announcements, partner outreach and replies on the club’s channels.", "requirements": "Clear written and spoken communication, quick replies, teamwork with other clubs and sponsors"}, {"id": "p-events", "title": "Event Operations Coordinator", "shortName": "Event Operations", "department": "Logistics & Planning", "quota": 5, "description": "Support on-ground logistics, venue booking coordination, and stage management during events.", "requirements": "Teamwork, problem-solving under pressure, on-site event coordination experience"}]}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Some fields are not valid.", "fields": {"positions[0].description": "Enter the position description."}}}
```
### 26 Malformed timestamp

```http
POST /api/executive/campaigns/sab-2026/publish
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"club": "Student Activities Board (SAB)", "name": "SAB Recruitment 2026", "description": "Join our student community and help organize creative campus events, lead multimedia storytelling, and foster campus life across university cohorts.", "instructions": "Fill in your student information, attach your CV as a PDF (max 5 MB), write a motivation statement (max 300 words), and choose the interview time slots you can attend. Submit one application for each position you apply for.", "opensAt": "not-a-date", "closesAt": "2026-10-30T23:59:00+07:00", "interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "positions": [{"id": "p-content", "title": "Content Team Specialist", "shortName": "Content", "department": "Media & Communications", "quota": 3, "description": "Write engaging social media posts, press copy, and campaign narratives.", "requirements": "Strong copywriting skills, familiarity with university channels, creative storytelling"}, {"id": "p-comms", "title": "Communications Officer", "shortName": "Communications", "department": "External Relations", "quota": 2, "description": "Handle announcements, partner outreach and replies on the club’s channels.", "requirements": "Clear written and spoken communication, quick replies, teamwork with other clubs and sponsors"}, {"id": "p-events", "title": "Event Operations Coordinator", "shortName": "Event Operations", "department": "Logistics & Planning", "quota": 5, "description": "Support on-ground logistics, venue booking coordination, and stage management during events.", "requirements": "Teamwork, problem-solving under pressure, on-site event coordination experience"}]}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Some fields are not valid.", "fields": {"opensAt": "Enter a valid timestamp with timezone."}}}
```
### 27 Unknown existing position

```http
POST /api/executive/campaigns/sab-2026/publish
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"club": "Student Activities Board (SAB)", "name": "SAB Recruitment 2026", "description": "Join our student community and help organize creative campus events, lead multimedia storytelling, and foster campus life across university cohorts.", "instructions": "Fill in your student information, attach your CV as a PDF (max 5 MB), write a motivation statement (max 300 words), and choose the interview time slots you can attend. Submit one application for each position you apply for.", "opensAt": "2026-09-15T00:00:00+07:00", "closesAt": "2026-10-30T23:59:00+07:00", "interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "positions": [{"id": "missing", "title": "Content Team Specialist", "shortName": "Content", "department": "Media & Communications", "quota": 3, "description": "Write engaging social media posts, press copy, and campaign narratives.", "requirements": "Strong copywriting skills, familiarity with university channels, creative storytelling"}, {"id": "p-comms", "title": "Communications Officer", "shortName": "Communications", "department": "External Relations", "quota": 2, "description": "Handle announcements, partner outreach and replies on the club’s channels.", "requirements": "Clear written and spoken communication, quick replies, teamwork with other clubs and sponsors"}, {"id": "p-events", "title": "Event Operations Coordinator", "shortName": "Event Operations", "department": "Logistics & Planning", "quota": 5, "description": "Support on-ground logistics, venue booking coordination, and stage management during events.", "requirements": "Teamwork, problem-solving under pressure, on-site event coordination experience"}]}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Some fields are not valid.", "fields": {"positions[0].id": "Choose an existing campaign position or omit the id for a new position."}}}
```
### 28 Duplicate position id

```http
POST /api/executive/campaigns/sab-2026/publish
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"club": "Student Activities Board (SAB)", "name": "SAB Recruitment 2026", "description": "Join our student community and help organize creative campus events, lead multimedia storytelling, and foster campus life across university cohorts.", "instructions": "Fill in your student information, attach your CV as a PDF (max 5 MB), write a motivation statement (max 300 words), and choose the interview time slots you can attend. Submit one application for each position you apply for.", "opensAt": "2026-09-15T00:00:00+07:00", "closesAt": "2026-10-30T23:59:00+07:00", "interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "positions": [{"id": "p-content", "title": "Content Team Specialist", "shortName": "Content", "department": "Media & Communications", "quota": 3, "description": "Write engaging social media posts, press copy, and campaign narratives.", "requirements": "Strong copywriting skills, familiarity with university channels, creative storytelling"}, {"id": "p-content", "title": "Communications Officer", "shortName": "Communications", "department": "External Relations", "quota": 2, "description": "Handle announcements, partner outreach and replies on the club’s channels.", "requirements": "Clear written and spoken communication, quick replies, teamwork with other clubs and sponsors"}, {"id": "p-events", "title": "Event Operations Coordinator", "shortName": "Event Operations", "department": "Logistics & Planning", "quota": 5, "description": "Support on-ground logistics, venue booking coordination, and stage management during events.", "requirements": "Teamwork, problem-solving under pressure, on-site event coordination experience"}]}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Some fields are not valid.", "fields": {"positions[1].id": "Position ids must be unique."}}}
```
### 29 Overlapping offered windows

```http
POST /api/executive/campaigns/sab-2026/publish
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"club": "Student Activities Board (SAB)", "name": "SAB Recruitment 2026", "description": "Join our student community and help organize creative campus events, lead multimedia storytelling, and foster campus life across university cohorts.", "instructions": "Fill in your student information, attach your CV as a PDF (max 5 MB), write a motivation statement (max 300 words), and choose the interview time slots you can attend. Submit one application for each position you apply for.", "opensAt": "2026-09-15T00:00:00+07:00", "closesAt": "2026-10-30T23:59:00+07:00", "interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "positions": [{"id": "p-content", "title": "Content Team Specialist", "shortName": "Content", "department": "Media & Communications", "quota": 3, "description": "Write engaging social media posts, press copy, and campaign narratives.", "requirements": "Strong copywriting skills, familiarity with university channels, creative storytelling"}, {"id": "p-comms", "title": "Communications Officer", "shortName": "Communications", "department": "External Relations", "quota": 2, "description": "Handle announcements, partner outreach and replies on the club’s channels.", "requirements": "Clear written and spoken communication, quick replies, teamwork with other clubs and sponsors"}, {"id": "p-events", "title": "Event Operations Coordinator", "shortName": "Event Operations", "department": "Logistics & Planning", "quota": 5, "description": "Support on-ground logistics, venue booking coordination, and stage management during events.", "requirements": "Teamwork, problem-solving under pressure, on-site event coordination experience"}]}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Some fields are not valid.", "fields": {"interviewWindows[1].start": "Offered windows must not overlap."}}}
```
### 30 Missing body key

```http
PUT /api/executive/campaigns/sab-2026/draft
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"club": "Student Activities Board (SAB)", "description": "Join our student community and help organize creative campus events, lead multimedia storytelling, and foster campus life across university cohorts.", "instructions": "Fill in your student information, attach your CV as a PDF (max 5 MB), write a motivation statement (max 300 words), and choose the interview time slots you can attend. Submit one application for each position you apply for.", "opensAt": "2026-09-15T00:00:00+07:00", "closesAt": "2026-10-30T23:59:00+07:00", "interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "positions": [{"id": "p-content", "title": "Content Team Specialist", "shortName": "Content", "department": "Media & Communications", "quota": 3, "description": "Write engaging social media posts, press copy, and campaign narratives.", "requirements": "Strong copywriting skills, familiarity with university channels, creative storytelling"}, {"id": "p-comms", "title": "Communications Officer", "shortName": "Communications", "department": "External Relations", "quota": 2, "description": "Handle announcements, partner outreach and replies on the club’s channels.", "requirements": "Clear written and spoken communication, quick replies, teamwork with other clubs and sponsors"}, {"id": "p-events", "title": "Event Operations Coordinator", "shortName": "Event Operations", "department": "Logistics & Planning", "quota": 5, "description": "Support on-ground logistics, venue booking coordination, and stage management during events.", "requirements": "Teamwork, problem-solving under pressure, on-site event coordination experience"}]}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Some fields are not valid.", "fields": {"name": "Include this field."}}}
```
### 31 No client-owned publication state

```http
PUT /api/executive/campaigns/sab-2026/draft
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"club": "Student Activities Board (SAB)", "name": "SAB Recruitment 2026", "description": "Join our student community and help organize creative campus events, lead multimedia storytelling, and foster campus life across university cohorts.", "instructions": "Fill in your student information, attach your CV as a PDF (max 5 MB), write a motivation statement (max 300 words), and choose the interview time slots you can attend. Submit one application for each position you apply for.", "opensAt": "2026-09-15T00:00:00+07:00", "closesAt": "2026-10-30T23:59:00+07:00", "interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "positions": [{"id": "p-content", "title": "Content Team Specialist", "shortName": "Content", "department": "Media & Communications", "quota": 3, "description": "Write engaging social media posts, press copy, and campaign narratives.", "requirements": "Strong copywriting skills, familiarity with university channels, creative storytelling"}, {"id": "p-comms", "title": "Communications Officer", "shortName": "Communications", "department": "External Relations", "quota": 2, "description": "Handle announcements, partner outreach and replies on the club’s channels.", "requirements": "Clear written and spoken communication, quick replies, teamwork with other clubs and sponsors"}, {"id": "p-events", "title": "Event Operations Coordinator", "shortName": "Event Operations", "department": "Logistics & Planning", "quota": 5, "description": "Support on-ground logistics, venue booking coordination, and stage management during events.", "requirements": "Teamwork, problem-solving under pressure, on-site event coordination experience"}], "status": "published"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Some fields are not valid.", "fields": {"status": "This field is not accepted."}}}
```

## Phase-dependent examples and coordinator handoff

The successful Close request/response is deliberately located in the executable sequence of 05 (PR #52), after 04. It sends no body and expects 200 {campaign:{…}}. Repeated close returns the original closedEarlyAt. Confirmed-write/closed-write 409 checks belong after that phase or in isolated fresh runs; they must not close 02's shared sequence. All protected routes use the authentication/role precedence defined above, even where only representative denials are shown.

Malformed JSON example (the request body is intentionally not JSON):

```http
PUT /api/executive/campaigns/sab-2026/draft
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error":{"code":"VALIDATION_ERROR","message":"The body is not valid JSON.","fields":{}}}
```

After file 05 has confirmed the schedule, the following request is expected to return 409. It is shown as an isolated phase check, not an http block in 02's executable sequence: POST /api/executive/campaigns/sab-2026/close-applications with token exec -> {error:{code:CONFLICT,message:"The schedule is confirmed and read-only."}}. Likewise PUT draft, POST preview and POST publish are refused after confirmation without modifying data. The PA3 boundary evidence is recorded in brief/pa3/C3-verification-24127014.md and brief/pa3/C4-verification-24127014.md. Re-run these boundaries against the PA4 database-backed routes; historical mock acceptance does not establish PA4 acceptance.

The Executive can save incomplete initial data as a working draft and Publish it later under the schemas above. The default seed is published already; replaying initial publication from that seed must not destroy 04's applications. A separate coordinated initial-state fixture is needed to demonstrate that transition independently; it is not an extra campaign endpoint.

The seven endpoint rows are registered in docs/api/README.md. Minh retains ownership of that shared index; coordinate any future endpoint change with him and its consumers. The 02 sequence leaves the campaign published/open with original IDs so 03/04 can run.

## Changes

- 2026-12-03: R7 #98 adopts the shared M-5 assertNotConfirmed message, "The schedule is confirmed and read-only.", as requested in Minh's #140 integration review. Confirmed-state 409/read-only semantics are unchanged; this aligns the isolated phase check before caller implementation.

- 2026-12-02: address consumer review #131: replace remaining obsolete registration/A3 status wording with current registration and historical PA3 evidence references; preserve all HTTP examples and PA4 revalidation requirements.

- 2026-12-01: PA4 #94: document independent fresh-seed execution, canonical setup/draft persistence and the mock-to-database boundary; remove obsolete pre-implementation status. Existing HTTP examples, IDs, validation and endpoint shapes are unchanged. `studentB` adds no asserted allocated ID in this file. PA4 seed/server acceptance remains separate from the mock baseline.

- 2026-11-24: address PR #56 reference-integrity feedback: define the C4 position catalogue, reject deletion of assigned positions when replacing it, preserve all state on conflict, and add an isolated zero-application regression fixture.

- 2026-11-23: address Minh review: C4 is the sole setup owner; campaign writes compare read-only setup assertions atomically, reject stale forms and never overwrite setup; add isolated C3/C4/Public regression. Correct body-key count from ten to nine.
- 2026-11-22: initial A1 review version; named campaign collection, distinct working draft/public versions, existing /executive integration paths and Close success in 05. Coordinator registration and review remain prerequisites for merge.

## Isolated C3 -> C4 -> Public regression (before first application)

Scenario data: brief/pa3/fixtures/C3-C4-public-24127014.json. This is an explicit fixture description for a later A3 run, NOT an installed/reset API, NOT a second campaign and NOT a claim that the server has passed. A separate fresh fixture has the SAME sab-2026 identity, no applications and no schedule draft; the default 12-application sequence above must not be modified to run it. This section uses text blocks rather than executable http blocks so the teacher's default 01–07 traversal cannot accidentally change its fixture.

1. GET Executive campaign -> snapshot A. Save a working draft with a changed name and A assertions; Preview shows the name, but public content still has its previous name.
2. PUT C4 setup with snapshot B (interviewDate 2026-11-08; new offered window IDs/times in the JSON fixture); expect 200 setup B. This is allowed only in this no-application/no-draft fixture.
3. GET public -> original published name plus CURRENT setup B. No ID from A is offered to C5. GET Executive -> saved draft name plus CURRENT setup B, not its old setup A.
4. Submit the previously retained form A separately to Draft, Preview and Publish -> each 409 with the stale-setup message, no mutation. Do not make the assertions stale by removing required keys; the payload must remain structurally valid.
5. Reload setup B, preserve the edited campaign name, and retry Preview/Publish with B assertions -> 200; public now has the edited name and B setup. C5 must reject any old A window ID against the current campaign membership.

```text
POST /api/executive/campaigns/sab-2026/publish
Authorization: Bearer {{token:exec}}
Content-Type: application/json

<the complete captured C3 payload with snapshot A, from the JSON scenario>

HTTP/1.1 409 Conflict
{"error":{"code":"CONFLICT","message":"The interview setup changed. Reload it before saving or publishing the campaign."}}
```

The same stale response is required for PUT .../draft and POST .../preview. These are phase-specific API assertions for A3; static scenario validation only checks shapes and ID relationships, not backend behavior.

## Isolated assigned-position deletion regression

Fixture: brief/pa3/fixtures/C3-C4-position-reference-24127014.json. This is PLANNED_NOT_EXECUTED until A3 implements the API; no reset endpoint or change to the default seed is introduced. The default seed has applications for all positions, which would mask this assignment-only guard. Use a separate in-memory test fixture with no applications, the seed windows and an extra published position p-spare assigned to u-int-content.

1. Read public campaign, Executive working draft and setup; capture complete snapshots.
2. POST Publish with the complete fixture payload, omitting p-spare but preserving current setup assertions. Expect 409 with the exact assignment-reference message above, without fields.
3. Read all three resources again; assert deep equality to the snapshots, not just an unchanged status/count. No assignment is silently removed.
4. Remove only p-spare from u-int-content.positionIds using a complete PUT setup body, keeping all other setup values unchanged. Expect 200.
5. Retry the same Publish payload; expect 200, p-spare absent from public/Executive positions, all assignment IDs still resolve.
6. On a separate initial-unpublished fixture, persist a draft row, assign it in C4, then try removing it through PUT draft: expect the same 409 and unchanged snapshots. On the published fixture, a newly saved draft-only row is not selectable in C4 (400 assignments[i].positionIds[j]) until published. Preview cannot allocate a selectable position ID.

The JSON records explicit request bodies and assertions for A3. These isolated cases are outside the default teacher HTTP traversal so they cannot erase the applications needed by 04/05.
