# A2 interview setup contract draft — Anh (24127014)

Status: PREP ONLY, 2026-11-21. Proposed for C4, not registered in docs/api/ or implemented. All paths and new fields require review. Sources: PA#3 C4; business v1.1 sections 3.1/5 and BR-10/14; FRONTEND Q-02/Q-03; Son PR #26 (S1 D3 and S2 canonical assignment dependency); Minh's preparation notes.

## Proposed endpoints

| Method | Path | Role | Success |
|---|---|---|---|
| GET | /api/executive/campaigns/:id/interview-setup | executive | 200 {setup: InterviewSetup} |
| GET | /api/executive/campaigns/:id/interviewers | executive | 200 {items: InterviewerOption[]} |
| GET | /api/executive/campaigns/:id/rooms | executive | 200 {items: Room[]} |
| PUT | /api/executive/campaigns/:id/interview-setup | executive | 200 {setup: InterviewSetup}, canonical saved data |

No room creation, schedule generation, confirmed interview lookup or assessment endpoint is added. Scheduling belongs to Minh and assessments to Son. These paths do not collide with Son's GET /api/interviews: setup defines resources/qualification; that endpoint returns actual Confirmed assignments.

## Shared types and ownership

- InterviewSetup: campaignId:string; interviewDate:YYYY-MM-DD; interviewWindows:[{id:string,start:ISO,end:ISO}]; slotMinutes:15|20|30; roomIds:string[]; assignments:[{interviewerId:string,positionIds:string[],availability:[{start:ISO,end:ISO}]}]; locks as in A1.
- Update body is InterviewSetup without campaignId/locks. IDs and availability use the same timezone/window meanings as A1. Lists are atomic replacements, not implicit append operations. Failed requests do not partially update state.
- InterviewerOption: {id,name,positionIds,availability}. id is the user ID from users.json; only allowlisted names/assignment data are returned, never passwords. The existing seed stores this as userId; the proposed API boundary uses interviewerId in assignment rows to match Minh's schedule terminology. This translation needs team approval; do not rename user IDs or seed fields silently.
- Room: {id,name}, from the existing catalogue. roomIds selects available rooms for the campaign. No dynamic room management.
- A1 public campaign exposes interviewWindows including IDs for C5. Son submits windowIds as one JSON-array multipart field. Preserve existing IDs once applications reference them; an application's selected windows do not grant interview assignment or interviewer CV access.
- Interview windows are candidate availability choices, not the generated appointments. Do not regenerate these windows when slotMinutes changes unless the team/PO defines compatible behavior. Current seed windows last 20 minutes; A2 changing slotMinutes to 30 may make some choices unschedulable. That does not justify placing an interview outside availability.

## Validation proposals

Authenticate and require executive before reading protected data. Missing/invalid token 401; wrong role 403; unknown campaign 404. Malformed body 400 with shared error shape.

- slotMinutes must be a JSON number and one of 15/20/30; reject 0, 25, 20.5 and string "20" with fields.slotMinutes = "Choose 15, 20 or 30 minutes.".
- roomIds must contain unique existing room IDs. Unknown room -> proposed 400 on roomIds[i], not dynamic room creation. Empty selection may be saved as incomplete configuration; scheduling must report insufficient rooms. Team must agree whether C4 Save should require a room.
- assignments must refer to known interviewers and campaign positions; no duplicate interviewer rows or duplicate position IDs per row. One interviewer may serve more than one position. Proposed errors use assignments[i].interviewerId or assignments[i].positionIds[j].
- availability intervals must parse, start < end and be on interviewDate. Adjacent intervals are allowed. Proposal: reject overlapping duplicate intervals per interviewer to avoid ambiguous state; this is an implementation choice, not a new PO requirement.
- windows follow the same interval validation; when first-application locks are active, any change/removal of referenced windows or date -> 409 CONFLICT. Preserving equal values is allowed. Campaign confirmed -> 409 on configuration updates.
- Whether slot duration, rooms or interviewer availability may change while a schedule draft exists is an integration decision. Do not silently discard or approve a draft. This must be settled before implementing PUT, including A08 repair.
- Success returns saved setup for immediate UI update; error keeps the form. UI disables Save while a request is outstanding and maps indexed server fields to the corresponding submitted row.

## Candidate HTTP examples (static only)

The mock does not implement these routes. Four catalogue/setup examples and the invalid slot examples can precede application examples without closing the campaign. The A08 change is isolated until lifecycle/edit rules are approved.

### A2-E01 Read setup

```http
GET /api/executive/campaigns/sab-2026/interview-setup
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"setup": {"campaignId": "sab-2026", "interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "slotMinutes": 20, "roomIds": ["r-a", "r-b", "r-c"], "assignments": [{"interviewerId": "u-int-content", "positionIds": ["p-content"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:40:00+07:00"}]}, {"interviewerId": "u-int-comms", "positionIds": ["p-comms"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:00:00+07:00"}]}, {"interviewerId": "u-int-events", "positionIds": ["p-events"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T11:00:00+07:00"}]}], "locks": {"configuration": false, "interviewDate": true, "interviewWindows": true}}}
```
### A2-E02 Interviewer options

```http
GET /api/executive/campaigns/sab-2026/interviewers
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"items": [{"id": "u-int-content", "name": "Ngô Thanh Tâm", "positionIds": ["p-content"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:40:00+07:00"}]}, {"id": "u-int-comms", "name": "Lương Bảo Châu", "positionIds": ["p-comms"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:00:00+07:00"}]}, {"id": "u-int-events", "name": "Phạm Minh Đức", "positionIds": ["p-events"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T11:00:00+07:00"}]}]}
```
### A2-E03 Existing rooms

```http
GET /api/executive/campaigns/sab-2026/rooms
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"items": [{"id": "r-a", "name": "Room A (Media Lab)"}, {"id": "r-b", "name": "Room B (Conference Room)"}, {"id": "r-c", "name": "Room C (Studio)"}]}
```
### A2-E04 Save unchanged setup

```http
PUT /api/executive/campaigns/sab-2026/interview-setup
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "slotMinutes": 20, "roomIds": ["r-a", "r-b", "r-c"], "assignments": [{"interviewerId": "u-int-content", "positionIds": ["p-content"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:40:00+07:00"}]}, {"interviewerId": "u-int-comms", "positionIds": ["p-comms"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:00:00+07:00"}]}, {"interviewerId": "u-int-events", "positionIds": ["p-events"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T11:00:00+07:00"}]}]}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"setup": {"campaignId": "sab-2026", "interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "slotMinutes": 20, "roomIds": ["r-a", "r-b", "r-c"], "assignments": [{"interviewerId": "u-int-content", "positionIds": ["p-content"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:40:00+07:00"}]}, {"interviewerId": "u-int-comms", "positionIds": ["p-comms"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T10:00:00+07:00"}]}, {"interviewerId": "u-int-events", "positionIds": ["p-events"], "availability": [{"start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T11:00:00+07:00"}]}], "locks": {"configuration": false, "interviewDate": true, "interviewWindows": true}}}
```
### A2-E05 Invalid slot duration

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
### A2-E06 Invalid slot duration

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

## A08 repair proposal, not an approved fixture

A08 is Shortlisted for p-events and offers w-1100/w-1120/w-1140 (11:00–12:00). u-int-events is available 09:00–11:00. There is no positive-duration intersection. Keep A08 Unassigned under current data, with an honest reason. Proposed repair: Executive explicitly extends u-int-events availability to 11:20 through this setup API, if edit rules permit, then regenerate/revalidate the schedule through Minh's API. A08 may then fit 11:00–11:20, with a free room. Applicant windows and interviewer availability both still constrain the assignment (BR-10). Do not allow arbitrary manual override of availability.

The team may instead agree a suitable interviewer reassignment. Either choice changes real scheduling inputs through a permitted operation, not the status of A08 by hand. The operation should be placed before 05's success sequence, not hidden in an assessment example.

## Changes

- 2026-11-21: personal draft; field and lifecycle choices remain subject to owner review.
