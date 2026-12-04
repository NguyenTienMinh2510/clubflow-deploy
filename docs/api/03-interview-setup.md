# Interview setup — C4

Owner: Pham Nhut Anh. Original contract: issue #29; PA4 contract checkpoint: issue #94, 2026-12-01. The PA3 mock is implemented; acceptance of a database-backed PA4 server is recorded separately. Sources: PA#3 C4; business description sections 3.1/5 (BR-10/14), FRONTEND Q-02/Q-03, common API error/auth rules. Integration consumers: 02 public campaign, Son's 04 windowIds, Minh's 05 scheduling and PR #52. Keep the existing /executive setup path used by 05; role derives from Bearer token, not path.

## Endpoints

| Method | Path | Role | Success |
|---|---|---|---|
| GET | /api/executive/campaigns/:campaignId/interview-setup | executive | 200 {setup: InterviewSetup} |
| GET | /api/executive/campaigns/:campaignId/interviewers | executive | 200 {interviewers: InterviewerOption[]} |
| GET | /api/executive/campaigns/:campaignId/rooms | executive | 200 {rooms: Room[]} |
| PUT | /api/executive/campaigns/:campaignId/interview-setup | executive | 200 {setup: InterviewSetup} |

No room creation, schedule generation, assessment or Confirmed-interview read endpoint. Those read relations belong to 05/06. Qualification for a position never grants access to applicant CVs: the canonical Confirmed assignment must authorize that access independently. The existing endpoints are registered in the shared index owned by Minh; future endpoint changes require consumer review before implementation.

## Types and mapping

InterviewSetup = {campaignId, interviewDate, interviewWindows, slotMinutes, roomIds, assignments, locks}. campaignId:string; interviewDate:valid YYYY-MM-DD; slotMinutes:JSON integer 15/20/30. roomIds:string[] of existing rooms, no duplicates. locks:{configuration:boolean,interviewDate:boolean,interviewWindows:boolean}, computed on the server. Do not accept campaignId/locks in a write body.

InterviewWindow = {id:string,start:offset ISO timestamp,end:offset ISO timestamp}; start < end on interviewDate. Lists preserve stable IDs once applications reference them. Position IDs are from the campaign's positions; rooms are from the fixed catalogue. Assignment = {interviewerId:string,positionIds:string[],availability:[{start,end}]}. One interviewer may serve multiple positions; each interviewer appears at most once in assignments. The wire interviewerId is the users.json ID, e.g. u-int-events; seed interviewers.json calls it userId. Translate at the API boundary, not by changing identity. The update is atomic replacement of this campaign's setup, preserving other campaigns' records if future mock storage includes them; no multi-campaign UI is introduced.

InterviewerOption = {id,name,positionIds,availability}. Include only existing interviewer-role users and safe display/assignment fields, never passwords or tokens. Room = {id,name}. Catalogues are resource-named wrappers, not paginated items. Empty mode: interviewers:[], rooms:[], and lists inside setup are []; setup itself stays an object.

## Authoritative setup, publication and storage integration

C4 is the ONLY writer for persisted interviewDate/interviewWindows/slotMinutes/roomIds/assignments. The same campaign setup is read by 02 Public/Executive/Preview projections and 04 window membership validation. C3 payload date/windows are read-only assertions of that canonical setup: stale assertions produce 409, never overwrite these fields. See PR #56's isolated C3 -> C4 -> Public regression. This resolves data ownership; two independent copies in a campaign working draft and interview setup are forbidden.

For the current mock integration, canonical date/windows/slotMinutes/roomIds reside on the campaign record, and canonical assignments/availability use db.interviewers records keyed by campaignId + userId. The API maps userId to interviewerId at the boundary. These are the underlying parts of ONE setup adaptor, not per-screen snapshots. A working campaign draft must not persist competing setup values. Successful PUT updates canonical configuration atomically and all subsequent projections read it, including public published campaigns; C3 content remains unchanged. Date/window changes still require no applications and no protected draft state.

On fresh initialization only, the existing seed's absent roomIds is normalized to all current room catalogue IDs to preserve the baseline scenario. Persist that explicit selection. Once saved, [] means NO selected rooms, never "use all rooms". Do not use a falsy/empty fallback during reads or generation. GET rooms always returns the full safe catalogue independent of selection; GET setup returns the selected IDs. The PA3 mock persists this selection in memory; PA4 route #97 must persist it in the database. Minh owns consuming it in Generate/PATCH.

Generate may try only room IDs in the saved selection; with [] it assigns no room and reports Unassigned. A schedule edit choosing a catalogue room outside selection is 400 VALIDATION_ERROR at rows[i].roomId, with no partial schedule mutation. A room ID absent from the catalogue is also invalid. Never delete/filter db.rooms itself to represent selection, because that would change the shared catalogue rather than the campaign configuration.

## Position catalogue shared with C3

When the campaign has a published version, assignments[].positionIds must resolve in its current published positions (GET /api/campaigns/:campaignId). A position added only to a C3 working draft or unsaved Preview is not selectable: PUT setup rejects it with 400 VALIDATION_ERROR at assignments[i].positionIds[j], without changing setup. Publish the new row through C3 before assigning it here. Before first publication only, use the persisted Executive working-draft positions (GET /api/executive/campaigns/:campaignId); save the draft first to obtain stable IDs. Preview cannot allocate IDs or expand this catalogue. The C4 screen loads the appropriate saved catalogue and never unions it with unsaved C3 rows.

C3 cannot remove a catalogue position still referenced by this setup: Publish (or initial-unpublished PUT draft) returns 409 without changing public data, the working draft or setup. Only an explicit PUT setup may remove the assignment; then C3 can retry, subject to independent application/Confirmed locks. Assignment validation and catalogue replacement are atomic relative to each other. See 02-campaigns.md, Position catalogue and setup references, for the exact error and precedence. This contract does not permit automatic removal of assignments or selection from an obsolete draft.

Isolated reference-integrity scenarios (the PA3 run is recorded in brief/pa3/C4-verification-24127014.md; repeat against the PA4 backend): save a new draft-only row on a published campaign, try assigning its returned ID -> 400 indexed position error and unchanged setup; publish it -> 200, then assign it -> 200. Also use brief/pa3/fixtures/C3-C4-position-reference-24127014.json from A1 to check a zero-application assigned position cannot be published away; after explicit unassignment the same Publish succeeds. These fixtures are separate from the default 01–07 seed traversal.

## Time and validation

Use authoritative server now() from the shared time contract, never Date.now() or submitted browser time for lifecycle gates. Use UTC+7 offsets consistently; compare parsed instants, not lexicographic display strings.

- All five body keys interviewDate/interviewWindows/slotMinutes/roomIds/assignments are required. Unknown fields -> 400 with their own field key. A missing/invalid JSON object -> 400 fields:{}.
- slotMinutes accepts only numeric integer 15,20,30. Reject string "20", fractions, 0,25,60 with fields.slotMinutes.
- interviewDate must be real and after the campaign's acceptance period. Windows must be nonempty, uniquely identified and on that date, with start < end. Offered windows do not overlap; adjacent windows are valid.
- Do not require a candidate window's duration to equal slotMinutes. Applicant choices describe availability; appointments must fit the allowed windows and the interviewer's availability. In particular, changing slot duration must not silently rewrite referenced windows/IDs. Scheduling 05 must honor the selected duration rather than truncate an appointment or ignore an availability boundary. A duration with no valid appointment yields Unassigned with a reason, not a fabricated valid interview. Aligned with the updated 05 review at aea24f6: a candidate appointment starts at an offered window start, lasts exactly slotMinutes, and must end within that same chosen window. No subdivision into multiple starts or union of adjacent windows is introduced in this version. A 30-minute setting with only 20-minute offered windows therefore yields no fitting slots and an honest Unassigned reason.
- roomIds must refer to known room IDs. Empty room selection is allowed in saved setup so the UI can represent incomplete resources; scheduling reports no room where relevant. There is no room creation and no fake default room. Invalid element uses roomIds[i].
- assignments must reference actual interviewer-role users and existing positions, with unique IDs. Empty assignments and empty positionIds/availability lists are permitted: they mean no qualification/no availability, and scheduling must report Unassigned where appropriate.
- Availability entries must be real offset timestamps on interviewDate, start < end; reject overlapping entries for the same interviewer to keep interpretation deterministic. Adjacent ranges allowed. There is no requirement for different interviewers' availability to be disjoint.
- Error keys use submitted row indexes: assignments[2].interviewerId, assignments[2].positionIds[0], assignments[2].availability[0].end. Collect all field errors, return one message per field, do not partly apply an invalid update.

## Locks and existing draft

After the first valid application, interviewDate and interviewWindows are locked by Q-03. Exact preserved values are accepted; any change is 409, including deleting a referenced window. Slot duration, rooms and interviewer availability are separate settings. After Confirmed, reject any setup write with 409; leave data unchanged. Public campaign reads in 02 must reflect the authoritative saved setup, never a stale duplicate.

Before a schedule draft exists, validate and apply the complete replacement. With an existing draft, this initial contract permits an unchanged save or extension of existing interviewer availability with all other values preserved; this supports A08 without invalidating already-valid slots. Reassignment, shrinking availability, changing rooms/duration or changing date/windows while a draft exists returns 409 until a coordinated revalidation workflow is specified in 05. This is a conservative implementation choice for review, not a PO-mandated restriction. The UI must explain the conflict and preserve form input; it must not silently delete/confirm the schedule. The team may replace this policy with explicit whole-draft revalidation in a later documented contract change.

A08 has chosen 11:00–12:00, while u-int-events is initially free only until 11:00. It is correctly Unassigned. 05's reviewed sequence extends that interviewer's availability to 11:20 using this endpoint, then reassigns the appointment through the schedule API. No override permits an interview outside actual participant availability (BR-10). Close Applications does not itself freeze interviewer availability; confirmation does.

## Error precedence and successful save

Authenticate/role -> resolve campaign -> Confirmed lock -> JSON/type/field validation -> application/draft locks -> atomic save. Missing/invalid token 401 UNAUTHENTICATED; wrong role 403 FORBIDDEN; unknown campaign 404 NOT_FOUND; invalid fields 400 VALIDATION_ERROR with fields; locked state 409 CONFLICT without fields. Unexpected failure 500 SERVER_ERROR, shared error mode overrides matched routes as documented. Only 400 has fields. GETs never mutate data. The success body returns the complete canonical setup; frontend updates from it and does not reload.

## PA4 persistence and fresh-seed boundary

The mock-specific record layout above explains the PA3 adapter, not a required PA4 database layout. Minh owns schema/seed representation (#115). PA4 route #97 must persist one canonical setup and project it into 02, rather than storing competing C3/C4 copies. Persist selected room IDs separately from the room catalogue: a saved empty selection must remain empty after a server restart without reseeding. The legacy mock initialization fallback for absent `roomIds` is not permission to refill an explicitly empty selection during PA4 reads, saves or schedule generation. Seed the initial selection explicitly.

Run this file independently from a fresh seed; do not run 02 first. The initial setup supplies the existing windows, three catalogue rooms, three interviewer assignments and availability shown below, with applications already present and no confirmed schedule. This file reads its own catalogues, saves setup, verifies one-room and empty selections, checks the unchanged catalogue, and restores the baseline selection. It does not rely on an earlier campaign draft save or schedule mutation. The checker's existing authentication bootstrap resolves `{{token:exec}}` from the target server.

The extra PA4 `studentB` application does not change any application/interview ID asserted here: there are no such assertions in this sequence. Application presence still activates the same date/window locks. Check the actual #115 seed and shared clock before declaring PA4 backend acceptance; the current mock remains the independently runnable baseline. No reset, fixture or time-changing endpoint is added.

## Executable examples

On a fresh normal mock, independently of 02. This sequence deliberately keeps the seed resources and the initial u-int-events availability unchanged so 04/05 retain their expected inputs. Expected-response ellipses are checker wildcards. For the PA4 backend, reseed before this file and verify the preconditions above; static parsing or mock success alone is not PA4 acceptance.

### 01 Read setup

```http
GET /api/executive/campaigns/sab-2026/interview-setup
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"setup": {"interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "slotMinutes": 20, "roomIds": ["r-a", "r-b", "r-c"], "assignments": [{"interviewerId": "u-int-content", "positionIds": ["p-content"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:40:00+07:00"}]}, {"interviewerId": "u-int-comms", "positionIds": ["p-comms"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:00:00+07:00"}]}, {"interviewerId": "u-int-events", "positionIds": ["p-events"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T11:00:00+07:00"}]}], "campaignId": "sab-2026", "locks": {"configuration": false, "interviewDate": true, "interviewWindows": true}}}
```
### 02 Interviewer catalogue

```http
GET /api/executive/campaigns/sab-2026/interviewers
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"interviewers": [{"id": "u-int-content", "name": "Ngô Thanh Tâm", "positionIds": ["p-content"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:40:00+07:00"}]}, {"id": "u-int-comms", "name": "Lương Bảo Châu", "positionIds": ["p-comms"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:00:00+07:00"}]}, {"id": "u-int-events", "name": "Phạm Minh Đức", "positionIds": ["p-events"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T11:00:00+07:00"}]}]}
```
### 03 Fixed room catalogue

```http
GET /api/executive/campaigns/sab-2026/rooms
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"rooms": [{"id": "r-a", "name": "Room A (Media Lab)"}, {"id": "r-b", "name": "Room B (Conference Room)"}, {"id": "r-c", "name": "Room C (Studio)"}]}
```
### 04 Save unchanged setup

```http
PUT /api/executive/campaigns/sab-2026/interview-setup
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "slotMinutes": 20, "roomIds": ["r-a", "r-b", "r-c"], "assignments": [{"interviewerId": "u-int-content", "positionIds": ["p-content"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:40:00+07:00"}]}, {"interviewerId": "u-int-comms", "positionIds": ["p-comms"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:00:00+07:00"}]}, {"interviewerId": "u-int-events", "positionIds": ["p-events"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T11:00:00+07:00"}]}]}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"setup": {"interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "slotMinutes": 20, "roomIds": ["r-a", "r-b", "r-c"], "assignments": [{"interviewerId": "u-int-content", "positionIds": ["p-content"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:40:00+07:00"}]}, {"interviewerId": "u-int-comms", "positionIds": ["p-comms"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:00:00+07:00"}]}, {"interviewerId": "u-int-events", "positionIds": ["p-events"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T11:00:00+07:00"}]}], "campaignId": "sab-2026", "locks": {"configuration": false, "interviewDate": true, "interviewWindows": true}}}
```
### 05 Invalid duration

```http
PUT /api/executive/campaigns/sab-2026/interview-setup
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "slotMinutes": 25, "roomIds": ["r-a", "r-b", "r-c"], "assignments": [{"interviewerId": "u-int-content", "positionIds": ["p-content"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:40:00+07:00"}]}, {"interviewerId": "u-int-comms", "positionIds": ["p-comms"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:00:00+07:00"}]}, {"interviewerId": "u-int-events", "positionIds": ["p-events"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T11:00:00+07:00"}]}]}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Some fields are not valid.", "fields": {"slotMinutes": "Choose 15, 20 or 30 minutes."}}}
```
### 06 Invalid duration

```http
PUT /api/executive/campaigns/sab-2026/interview-setup
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "slotMinutes": "20", "roomIds": ["r-a", "r-b", "r-c"], "assignments": [{"interviewerId": "u-int-content", "positionIds": ["p-content"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:40:00+07:00"}]}, {"interviewerId": "u-int-comms", "positionIds": ["p-comms"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:00:00+07:00"}]}, {"interviewerId": "u-int-events", "positionIds": ["p-events"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T11:00:00+07:00"}]}]}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Some fields are not valid.", "fields": {"slotMinutes": "Choose 15, 20 or 30 minutes."}}}
```
### 07 Invalid duration

```http
PUT /api/executive/campaigns/sab-2026/interview-setup
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "slotMinutes": 20.5, "roomIds": ["r-a", "r-b", "r-c"], "assignments": [{"interviewerId": "u-int-content", "positionIds": ["p-content"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:40:00+07:00"}]}, {"interviewerId": "u-int-comms", "positionIds": ["p-comms"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:00:00+07:00"}]}, {"interviewerId": "u-int-events", "positionIds": ["p-events"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T11:00:00+07:00"}]}]}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Some fields are not valid.", "fields": {"slotMinutes": "Choose 15, 20 or 30 minutes."}}}
```
### 08 Protected read

```http
GET /api/executive/campaigns/sab-2026/interview-setup
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHENTICATED", "message": "Sign in first."}}
```
### 09 Protected read

```http
GET /api/executive/campaigns/sab-2026/interview-setup
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Your role may not do this."}}
```
### 10 Protected read

```http
GET /api/executive/campaigns/sab-2026/interviewers
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHENTICATED", "message": "Sign in first."}}
```
### 11 Protected read

```http
GET /api/executive/campaigns/sab-2026/interviewers
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Your role may not do this."}}
```
### 12 Protected read

```http
GET /api/executive/campaigns/sab-2026/rooms
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHENTICATED", "message": "Sign in first."}}
```
### 13 Protected read

```http
GET /api/executive/campaigns/sab-2026/rooms
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Your role may not do this."}}
```
### 14 Protected update

```http
PUT /api/executive/campaigns/sab-2026/interview-setup
Content-Type: application/json

{"interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "slotMinutes": 20, "roomIds": ["r-a", "r-b", "r-c"], "assignments": [{"interviewerId": "u-int-content", "positionIds": ["p-content"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:40:00+07:00"}]}, {"interviewerId": "u-int-comms", "positionIds": ["p-comms"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:00:00+07:00"}]}, {"interviewerId": "u-int-events", "positionIds": ["p-events"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T11:00:00+07:00"}]}]}
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHENTICATED", "message": "Sign in first."}}
```
### 15 Protected update

```http
PUT /api/executive/campaigns/sab-2026/interview-setup
Authorization: Bearer {{token:int-content}}
Content-Type: application/json

{"interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "slotMinutes": 20, "roomIds": ["r-a", "r-b", "r-c"], "assignments": [{"interviewerId": "u-int-content", "positionIds": ["p-content"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:40:00+07:00"}]}, {"interviewerId": "u-int-comms", "positionIds": ["p-comms"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:00:00+07:00"}]}, {"interviewerId": "u-int-events", "positionIds": ["p-events"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T11:00:00+07:00"}]}]}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Your role may not do this."}}
```
### 16 Missing campaign

```http
GET /api/executive/campaigns/missing/interview-setup
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "No campaign missing."}}
```
### 17 Missing campaign

```http
GET /api/executive/campaigns/missing/interviewers
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "No campaign missing."}}
```
### 18 Missing campaign

```http
GET /api/executive/campaigns/missing/rooms
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "No campaign missing."}}
```
### 19 Unknown room

```http
PUT /api/executive/campaigns/sab-2026/interview-setup
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "slotMinutes": 20, "roomIds": ["missing"], "assignments": [{"interviewerId": "u-int-content", "positionIds": ["p-content"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:40:00+07:00"}]}, {"interviewerId": "u-int-comms", "positionIds": ["p-comms"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:00:00+07:00"}]}, {"interviewerId": "u-int-events", "positionIds": ["p-events"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T11:00:00+07:00"}]}]}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Some fields are not valid.", "fields": {"roomIds[0]": "Choose an existing room."}}}
```
### 20 Applicant is not an interviewer

```http
PUT /api/executive/campaigns/sab-2026/interview-setup
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "slotMinutes": 20, "roomIds": ["r-a", "r-b", "r-c"], "assignments": [{"interviewerId": "u-studenta", "positionIds": ["p-content"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:40:00+07:00"}]}, {"interviewerId": "u-int-comms", "positionIds": ["p-comms"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:00:00+07:00"}]}, {"interviewerId": "u-int-events", "positionIds": ["p-events"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T11:00:00+07:00"}]}]}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Some fields are not valid.", "fields": {"assignments[0].interviewerId": "Choose an interviewer account."}}}
```
### 21 Unknown position

```http
PUT /api/executive/campaigns/sab-2026/interview-setup
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "slotMinutes": 20, "roomIds": ["r-a", "r-b", "r-c"], "assignments": [{"interviewerId": "u-int-content", "positionIds": ["missing"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:40:00+07:00"}]}, {"interviewerId": "u-int-comms", "positionIds": ["p-comms"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:00:00+07:00"}]}, {"interviewerId": "u-int-events", "positionIds": ["p-events"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T11:00:00+07:00"}]}]}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Some fields are not valid.", "fields": {"assignments[0].positionIds[0]": "Choose an existing campaign position."}}}
```
### 22 Nonpositive availability

```http
PUT /api/executive/campaigns/sab-2026/interview-setup
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "slotMinutes": 20, "roomIds": ["r-a", "r-b", "r-c"], "assignments": [{"interviewerId": "u-int-content", "positionIds": ["p-content"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:00:00+07:00"}]}, {"interviewerId": "u-int-comms", "positionIds": ["p-comms"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:00:00+07:00"}]}, {"interviewerId": "u-int-events", "positionIds": ["p-events"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T11:00:00+07:00"}]}]}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Some fields are not valid.", "fields": {"assignments[0].availability[0].end": "End must be after start."}}}
```
### 23 Duplicate room

```http
PUT /api/executive/campaigns/sab-2026/interview-setup
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "slotMinutes": 20, "roomIds": ["r-a", "r-a"], "assignments": [{"interviewerId": "u-int-content", "positionIds": ["p-content"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:40:00+07:00"}]}, {"interviewerId": "u-int-comms", "positionIds": ["p-comms"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:00:00+07:00"}]}, {"interviewerId": "u-int-events", "positionIds": ["p-events"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T11:00:00+07:00"}]}]}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Some fields are not valid.", "fields": {"roomIds[1]": "Room ids must be unique."}}}
```
### 24 Impossible calendar date

```http
PUT /api/executive/campaigns/sab-2026/interview-setup
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"interviewDate": "2026-02-30", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "slotMinutes": 20, "roomIds": ["r-a", "r-b", "r-c"], "assignments": [{"interviewerId": "u-int-content", "positionIds": ["p-content"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:40:00+07:00"}]}, {"interviewerId": "u-int-comms", "positionIds": ["p-comms"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:00:00+07:00"}]}, {"interviewerId": "u-int-events", "positionIds": ["p-events"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T11:00:00+07:00"}]}]}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Some fields are not valid.", "fields": {"interviewDate": "Enter a valid interview date."}}}
```
### 25 Missing body key

```http
PUT /api/executive/campaigns/sab-2026/interview-setup
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "slotMinutes": 20, "roomIds": ["r-a", "r-b", "r-c"]}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Some fields are not valid.", "fields": {"assignments": "Include this field."}}}
```
### 26 Preserve offered windows after applications

```http
PUT /api/executive/campaigns/sab-2026/interview-setup
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}], "slotMinutes": 20, "roomIds": ["r-a", "r-b", "r-c"], "assignments": [{"interviewerId": "u-int-content", "positionIds": ["p-content"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:40:00+07:00"}]}, {"interviewerId": "u-int-comms", "positionIds": ["p-comms"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:00:00+07:00"}]}, {"interviewerId": "u-int-events", "positionIds": ["p-events"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T11:00:00+07:00"}]}]}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CONFLICT", "message": "The interview date and offered windows are locked after the first application."}}
```

## Room-selection sequence (same fresh normal run)

These examples execute after the earlier 26, when no schedule draft exists. They change only selection, never date/windows/availability; the last PUT restores all seed-selected rooms before 04/05. Both one-room and empty selection must be persisted, not projected from the catalogue on read.

### 27 Select one room

```http
PUT /api/executive/campaigns/sab-2026/interview-setup
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "slotMinutes": 20, "roomIds": ["r-a"], "assignments": [{"interviewerId": "u-int-content", "positionIds": ["p-content"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:40:00+07:00"}]}, {"interviewerId": "u-int-comms", "positionIds": ["p-comms"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:00:00+07:00"}]}, {"interviewerId": "u-int-events", "positionIds": ["p-events"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T11:00:00+07:00"}]}]}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"setup": {"interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "slotMinutes": 20, "roomIds": ["r-a"], "assignments": [{"interviewerId": "u-int-content", "positionIds": ["p-content"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:40:00+07:00"}]}, {"interviewerId": "u-int-comms", "positionIds": ["p-comms"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:00:00+07:00"}]}, {"interviewerId": "u-int-events", "positionIds": ["p-events"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T11:00:00+07:00"}]}], "campaignId": "sab-2026", "locks": {"configuration": false, "interviewDate": true, "interviewWindows": true}}}
```
### 28 Read persisted one-room selection

```http
GET /api/executive/campaigns/sab-2026/interview-setup
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"setup": {"interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "slotMinutes": 20, "roomIds": ["r-a"], "assignments": [{"interviewerId": "u-int-content", "positionIds": ["p-content"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:40:00+07:00"}]}, {"interviewerId": "u-int-comms", "positionIds": ["p-comms"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:00:00+07:00"}]}, {"interviewerId": "u-int-events", "positionIds": ["p-events"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T11:00:00+07:00"}]}], "campaignId": "sab-2026", "locks": {"configuration": false, "interviewDate": true, "interviewWindows": true}}}
```
### 29 Select no rooms

```http
PUT /api/executive/campaigns/sab-2026/interview-setup
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "slotMinutes": 20, "roomIds": [], "assignments": [{"interviewerId": "u-int-content", "positionIds": ["p-content"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:40:00+07:00"}]}, {"interviewerId": "u-int-comms", "positionIds": ["p-comms"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:00:00+07:00"}]}, {"interviewerId": "u-int-events", "positionIds": ["p-events"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T11:00:00+07:00"}]}]}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"setup": {"interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "slotMinutes": 20, "roomIds": [], "assignments": [{"interviewerId": "u-int-content", "positionIds": ["p-content"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:40:00+07:00"}]}, {"interviewerId": "u-int-comms", "positionIds": ["p-comms"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:00:00+07:00"}]}, {"interviewerId": "u-int-events", "positionIds": ["p-events"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T11:00:00+07:00"}]}], "campaignId": "sab-2026", "locks": {"configuration": false, "interviewDate": true, "interviewWindows": true}}}
```
### 30 Read persisted empty selection

```http
GET /api/executive/campaigns/sab-2026/interview-setup
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"setup": {"interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "slotMinutes": 20, "roomIds": [], "assignments": [{"interviewerId": "u-int-content", "positionIds": ["p-content"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:40:00+07:00"}]}, {"interviewerId": "u-int-comms", "positionIds": ["p-comms"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:00:00+07:00"}]}, {"interviewerId": "u-int-events", "positionIds": ["p-events"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T11:00:00+07:00"}]}], "campaignId": "sab-2026", "locks": {"configuration": false, "interviewDate": true, "interviewWindows": true}}}
```
### 31 Catalogue remains complete while selection is empty

```http
GET /api/executive/campaigns/sab-2026/rooms
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"rooms": [{"id": "r-a", "name": "Room A (Media Lab)"}, {"id": "r-b", "name": "Room B (Conference Room)"}, {"id": "r-c", "name": "Room C (Studio)"}]}
```
### 32 Restore baseline selection before applications/scheduling

```http
PUT /api/executive/campaigns/sab-2026/interview-setup
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "slotMinutes": 20, "roomIds": ["r-a", "r-b", "r-c"], "assignments": [{"interviewerId": "u-int-content", "positionIds": ["p-content"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:40:00+07:00"}]}, {"interviewerId": "u-int-comms", "positionIds": ["p-comms"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:00:00+07:00"}]}, {"interviewerId": "u-int-events", "positionIds": ["p-events"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T11:00:00+07:00"}]}]}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"setup": {"interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "slotMinutes": 20, "roomIds": ["r-a", "r-b", "r-c"], "assignments": [{"interviewerId": "u-int-content", "positionIds": ["p-content"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:40:00+07:00"}]}, {"interviewerId": "u-int-comms", "positionIds": ["p-comms"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:00:00+07:00"}]}, {"interviewerId": "u-int-events", "positionIds": ["p-events"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T11:00:00+07:00"}]}], "campaignId": "sab-2026", "locks": {"configuration": false, "interviewDate": true, "interviewWindows": true}}}
```

## Cross-file success and phase checks

The second successful PUT is the existing example in 05: it submits the same full setup with u-int-events availability extended from 11:00 to 11:20, expects 200 {setup:{…}}, and must not reset other interviewer records or the schedule. Keeping that mutation out of 03 is deliberate: otherwise 05's initial A08 Unassigned example would be false. Coordinator endpoint coverage must include this cross-file example.

After 05 confirms, PUT setup -> 409 CONFLICT, message "The schedule is confirmed and read-only."; check on that phase or an isolated run. Before-first-application date/window edits and 15/30 duration success should be tested on an explicitly coordinated initial-state scenario, not by deleting existing application references. PA3 mock-mode and interval/submission-lock checks are recorded in brief/pa3/C4-verification-24127014.md. Repeat the applicable checks against the real PA4 server; historical mock results are not PA4 acceptance.

## Changes

- 2026-12-03: R7 #98 adopts the shared M-5 assertNotConfirmed message, "The schedule is confirmed and read-only.", as requested in Minh's #140 integration review. Confirmed-state 409/read-only semantics are unchanged; this aligns the isolated phase check before caller implementation.

- 2026-12-02: address consumer review #131: replace remaining obsolete registration/A3 status wording with current registration and historical PA3 evidence references; preserve all HTTP examples and PA4 revalidation requirements.

- 2026-12-01: PA4 #94: document independent fresh-seed execution, canonical setup/draft persistence and the mock-to-database boundary; remove obsolete pre-implementation status. Existing HTTP examples, IDs, validation and endpoint shapes are unchanged. `studentB` adds no asserted allocated ID in this file. PA4 seed/server acceptance remains separate from the mock baseline.

- 2026-11-24: align with A1 PR #56 reference-integrity correction: select published positions (persisted draft only before initial publication), reject draft-only IDs, and require explicit C4 unassignment before C3 removes referenced catalogue positions.

- 2026-11-23: make setup storage ownership and room selection explicit; add persist/read one-room/empty/restore sequence, unchanged catalogue and isolated unselected-room consumer regression; cross-reference stale C3 assertions in 02.
- 2026-11-22: A2 review contract; preserve path/body compatibility with PR #52's A08 availability update; use named catalogue wrappers. Coordinator index registration and peer review are merge prerequisites. Updated 05 slot policy at aea24f6 is reflected above.

## Isolated consumer regression — catalogue room not selected

Planned A3/M4 integration case; no runtime result is claimed. On a dedicated fresh fixture, choose only r-a through C4, close applications and Generate through 05. Every assigned room must be r-a. Then PATCH an otherwise valid row with roomId r-b (which exists in the unchanged catalogue but not selection) -> 400 fields.rows[0].roomId, and verify the schedule did not change. Repeat with selection [] in a separate no-draft fixture -> no assigned room and explicit Unassigned reasons. Restore/restart afterward; do not insert these phase changes before 04's successful submissions.

## Stable-window compatibility with 04

04's multipart field windowIds is a JSON array of distinct offered IDs. Current seed IDs w-0900 through w-1140 are unchanged by this file's normal examples. 02 public detail provides canonical windows; qualification/room selection does not change that membership. Once the first application references windows, changing date, ID membership or times is a 409 lock conflict. Before the first application C4 may replace them, but C3 old assertions are refused per 02; Public and C5 must use the new IDs. This is source/schema alignment by Anh, not a claim that Son has approved the integration. Son should confirm D3 against the updated contracts; 06's separate canonical interview/time fixture remains another owner task.
