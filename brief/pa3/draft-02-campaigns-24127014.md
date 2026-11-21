# A1 campaign contract draft — Anh (24127014)

Status: PREP ONLY, 2026-11-21. For issue #23 and team review; not a registered API contract. All added wire fields and endpoint choices below are proposals. Stored outside docs/api/ so the teacher's checker cannot execute an unapproved API accidentally. No mock implementation or frontend call exists.

## Sources and dependencies

Business description v1.1 BR-01–04 and BR-14; PA#3 C1/C3; FRONTEND.md Q-02/Q-03; docs/api/README.md. Compared with Son PR #26, branch commit 4fa1d25, especially S1 D3/D5. See integration-24127014.md for example ordering and clock blockers.

## Endpoint table (proposed)

| Method | Path | Role | Success |
|---|---|---|---|
| GET | /api/campaigns | public | 200 {items: CampaignPublic[]} |
| GET | /api/campaigns/:id | public | 200 {campaign: CampaignPublic} |
| GET | /api/executive/campaigns/:id | executive | 200 {campaign: CampaignEditable} |
| PUT | /api/executive/campaigns/:id/draft | executive | 200 {campaign: CampaignEditable} |
| POST | /api/executive/campaigns/:id/preview | executive | 200 {campaign: CampaignPublic} without persistence |
| POST | /api/executive/campaigns/:id/publish | executive | 200 {campaign: CampaignEditable} |
| POST | /api/executive/campaigns/:id/close-applications | executive | 200 {campaign: CampaignEditable} |

The collection is bounded by the one-campaign scope, not a multi-campaign management feature. An items wrapper is proposed to align the meeting's list convention. Minh must approve the shared index entries; Son needs this read shape for C5.

## Payload and response contract

CampaignPublic: id, club, name, status, description, instructions, opensAt, closesAt, interviewDate, slotMinutes, interviewWindows, positions, acceptingApplications, closedEarlyAt. IDs/text are strings; status is draft/published internally but public reads return published only; timestamps are ISO 8601 with an explicit offset; interviewDate is YYYY-MM-DD; slotMinutes is 15/20/30. interviewWindows is [{id,start,end}]. positions is [{id,title,shortName,department,quota,description,requirements}], quota a positive integer for Publish. acceptingApplications is a derived boolean; closedEarlyAt is null or the server's close timestamp. Neither value comes from a client-supplied clock or acceptance flag. Proposed lifecycle fields require agreement with Son/Minh before use.

CampaignEditable extends this with locks: {configuration:boolean, interviewDate:boolean, interviewWindows:boolean}. The full configuration locks after schedule confirmation; date/windows lock after the first valid application. Lock flags are server-derived display hints, not permission overrides. Authoritative schedule relation and confirmed-state mapping belong to Minh.

Draft/Publish/Preview body: club, name, description, instructions, opensAt, closesAt, interviewDate, interviewWindows, positions. Dates and text have the types above. Existing position/window IDs must be preserved. New position rows omit id; the server supplies an ID on save. No client chooses status, acceptingApplications, closedEarlyAt or locks. slotMinutes is owned by setup, read here but changed through A2. No separate department resource is proposed: each position carries its department; group by department for display. Decide with the team whether a separate department model is needed before finalization.

Proposal for Draft: incomplete strings/lists permitted, supplied structures must have correct types; saving an already published campaign does not demote it or remove its currently valid public configuration. Published changes must preserve published validity. This still needs the team's decision about an initial draft versus the already-published seed. Do not reset seed applications or create a second campaign to bypass it.

Proposal for Preview: validate structural types and show the same public projection as C1, without saving, publishing or accepting applications. Required-field handling for incomplete previews remains a team decision; the example below uses complete valid data.

## Validation and state errors

- Authenticate first on Executive endpoints: no/invalid token 401 UNAUTHENTICATED; wrong role 403 FORBIDDEN. Use shared error shape. Public unknown or draft campaign: proposed 404 NOT_FOUND to avoid exposing drafts; unknown Executive resource: 404.
- Malformed JSON/wrong body type: 400 VALIDATION_ERROR. Blank required text on Publish: one message per invalid field in error.fields. Proposed required campaign text: club/name/description/instructions; position title/department/description/requirements. shortName is an optional display alias: final required list must be confirmed against the UI.
- opensAt and closesAt must parse and opensAt < closesAt. interviewDate is after the final acceptance date; windows have start < end on that date. No silent conversion from invalid dates. A date-only close is normalized to next-day midnight UTC+7; current seed has an explicit 23:59 timestamp and must not be silently rewritten.
- positions empty -> fields.positions = "Add at least one position."; quota not a number/integer or <=0 -> fields["positions[i].quota"] = "Enter a positive whole-number quota.". Quota does not cap applications (BR-03).
- Existing position referenced by an application cannot disappear on save: 409 CONFLICT; no partial mutation. Confirmed configuration change: 409 CONFLICT. Attempted changes to first-application locked date/windows: 409. Identical preserved locked values are not a change.
- Close body proposed as {}; use authoritative clock, record closedEarlyAt, derive acceptingApplications=false, preserve configured closesAt. First close and repeated close both 200 with the same closedEarlyAt (idempotent proposal). No reopening operation is added. Close of a draft: 409. After confirmation, reject configuration changes. These choices require team review.
- No arbitrary string-length maxima or new permissions are asserted as lecturer requirements. Unknown body-field handling and exact text messages need finalization.

## Candidate HTTP examples

These examples are for static review. The current mock has auth only; they are NOT runtime PASS. Read examples assume the existing published seed and fake clock; payload/state examples must be integrated into the shared sequence before moving to docs/api/. In particular, do not execute Close before Son's successful submission examples.

### A1-E01 Public list

```http
GET /api/campaigns
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"items": [{"id": "sab-2026", "club": "Student Activities Board (SAB)", "name": "SAB Recruitment 2026", "status": "published", "description": "Join our student community and help organize creative campus events, lead multimedia storytelling, and foster campus life across university cohorts.", "instructions": "Fill in your student information, attach your CV as a PDF (max 5 MB), write a motivation statement (max 300 words), and choose the interview time slots you can attend. Submit one application for each position you apply for.", "opensAt": "2026-09-15T00:00:00+07:00", "closesAt": "2026-10-30T23:59:00+07:00", "interviewDate": "2026-11-07", "slotMinutes": 20, "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "positions": [{"id": "p-content", "title": "Content Team Specialist", "shortName": "Content", "department": "Media & Communications", "quota": 3, "description": "Write engaging social media posts, press copy, and campaign narratives.", "requirements": "Strong copywriting skills, familiarity with university channels, creative storytelling"}, {"id": "p-comms", "title": "Communications Officer", "shortName": "Communications", "department": "External Relations", "quota": 2, "description": "Handle announcements, partner outreach and replies on the club’s channels.", "requirements": "Clear written and spoken communication, quick replies, teamwork with other clubs and sponsors"}, {"id": "p-events", "title": "Event Operations Coordinator", "shortName": "Event Operations", "department": "Logistics & Planning", "quota": 5, "description": "Support on-ground logistics, venue booking coordination, and stage management during events.", "requirements": "Teamwork, problem-solving under pressure, on-site event coordination experience"}], "acceptingApplications": true, "closedEarlyAt": null}]}
```

### A1-E02 Public detail

```http
GET /api/campaigns/sab-2026
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"campaign": {"id": "sab-2026", "club": "Student Activities Board (SAB)", "name": "SAB Recruitment 2026", "status": "published", "description": "Join our student community and help organize creative campus events, lead multimedia storytelling, and foster campus life across university cohorts.", "instructions": "Fill in your student information, attach your CV as a PDF (max 5 MB), write a motivation statement (max 300 words), and choose the interview time slots you can attend. Submit one application for each position you apply for.", "opensAt": "2026-09-15T00:00:00+07:00", "closesAt": "2026-10-30T23:59:00+07:00", "interviewDate": "2026-11-07", "slotMinutes": 20, "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "positions": [{"id": "p-content", "title": "Content Team Specialist", "shortName": "Content", "department": "Media & Communications", "quota": 3, "description": "Write engaging social media posts, press copy, and campaign narratives.", "requirements": "Strong copywriting skills, familiarity with university channels, creative storytelling"}, {"id": "p-comms", "title": "Communications Officer", "shortName": "Communications", "department": "External Relations", "quota": 2, "description": "Handle announcements, partner outreach and replies on the club’s channels.", "requirements": "Clear written and spoken communication, quick replies, teamwork with other clubs and sponsors"}, {"id": "p-events", "title": "Event Operations Coordinator", "shortName": "Event Operations", "department": "Logistics & Planning", "quota": 5, "description": "Support on-ground logistics, venue booking coordination, and stage management during events.", "requirements": "Teamwork, problem-solving under pressure, on-site event coordination experience"}], "acceptingApplications": true, "closedEarlyAt": null}}
```

### A1-E03 Executive detail

```http
GET /api/executive/campaigns/sab-2026
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"campaign": {"id": "sab-2026", "club": "Student Activities Board (SAB)", "name": "SAB Recruitment 2026", "status": "published", "description": "Join our student community and help organize creative campus events, lead multimedia storytelling, and foster campus life across university cohorts.", "instructions": "Fill in your student information, attach your CV as a PDF (max 5 MB), write a motivation statement (max 300 words), and choose the interview time slots you can attend. Submit one application for each position you apply for.", "opensAt": "2026-09-15T00:00:00+07:00", "closesAt": "2026-10-30T23:59:00+07:00", "interviewDate": "2026-11-07", "slotMinutes": 20, "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "positions": [{"id": "p-content", "title": "Content Team Specialist", "shortName": "Content", "department": "Media & Communications", "quota": 3, "description": "Write engaging social media posts, press copy, and campaign narratives.", "requirements": "Strong copywriting skills, familiarity with university channels, creative storytelling"}, {"id": "p-comms", "title": "Communications Officer", "shortName": "Communications", "department": "External Relations", "quota": 2, "description": "Handle announcements, partner outreach and replies on the club’s channels.", "requirements": "Clear written and spoken communication, quick replies, teamwork with other clubs and sponsors"}, {"id": "p-events", "title": "Event Operations Coordinator", "shortName": "Event Operations", "department": "Logistics & Planning", "quota": 5, "description": "Support on-ground logistics, venue booking coordination, and stage management during events.", "requirements": "Teamwork, problem-solving under pressure, on-site event coordination experience"}], "acceptingApplications": true, "closedEarlyAt": null, "locks": {"configuration": false, "interviewDate": true, "interviewWindows": true}}}
```

### A1-E04 Preview does not mutate

```http
POST /api/executive/campaigns/sab-2026/preview
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"club": "Student Activities Board (SAB)", "name": "SAB Recruitment 2026", "description": "Join our student community and help organize creative campus events, lead multimedia storytelling, and foster campus life across university cohorts.", "instructions": "Fill in your student information, attach your CV as a PDF (max 5 MB), write a motivation statement (max 300 words), and choose the interview time slots you can attend. Submit one application for each position you apply for.", "opensAt": "2026-09-15T00:00:00+07:00", "closesAt": "2026-10-30T23:59:00+07:00", "interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "positions": [{"id": "p-content", "title": "Content Team Specialist", "shortName": "Content", "department": "Media & Communications", "quota": 3, "description": "Write engaging social media posts, press copy, and campaign narratives.", "requirements": "Strong copywriting skills, familiarity with university channels, creative storytelling"}, {"id": "p-comms", "title": "Communications Officer", "shortName": "Communications", "department": "External Relations", "quota": 2, "description": "Handle announcements, partner outreach and replies on the club’s channels.", "requirements": "Clear written and spoken communication, quick replies, teamwork with other clubs and sponsors"}, {"id": "p-events", "title": "Event Operations Coordinator", "shortName": "Event Operations", "department": "Logistics & Planning", "quota": 5, "description": "Support on-ground logistics, venue booking coordination, and stage management during events.", "requirements": "Teamwork, problem-solving under pressure, on-site event coordination experience"}]}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"campaign": {"id": "sab-2026", "club": "Student Activities Board (SAB)", "name": "SAB Recruitment 2026", "status": "published", "description": "Join our student community and help organize creative campus events, lead multimedia storytelling, and foster campus life across university cohorts.", "instructions": "Fill in your student information, attach your CV as a PDF (max 5 MB), write a motivation statement (max 300 words), and choose the interview time slots you can attend. Submit one application for each position you apply for.", "opensAt": "2026-09-15T00:00:00+07:00", "closesAt": "2026-10-30T23:59:00+07:00", "interviewDate": "2026-11-07", "slotMinutes": 20, "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "positions": [{"id": "p-content", "title": "Content Team Specialist", "shortName": "Content", "department": "Media & Communications", "quota": 3, "description": "Write engaging social media posts, press copy, and campaign narratives.", "requirements": "Strong copywriting skills, familiarity with university channels, creative storytelling"}, {"id": "p-comms", "title": "Communications Officer", "shortName": "Communications", "department": "External Relations", "quota": 2, "description": "Handle announcements, partner outreach and replies on the club’s channels.", "requirements": "Clear written and spoken communication, quick replies, teamwork with other clubs and sponsors"}, {"id": "p-events", "title": "Event Operations Coordinator", "shortName": "Event Operations", "department": "Logistics & Planning", "quota": 5, "description": "Support on-ground logistics, venue booking coordination, and stage management during events.", "requirements": "Teamwork, problem-solving under pressure, on-site event coordination experience"}], "acceptingApplications": true, "closedEarlyAt": null}}
```

### A1-E05 Save current valid values

```http
PUT /api/executive/campaigns/sab-2026/draft
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"club": "Student Activities Board (SAB)", "name": "SAB Recruitment 2026", "description": "Join our student community and help organize creative campus events, lead multimedia storytelling, and foster campus life across university cohorts.", "instructions": "Fill in your student information, attach your CV as a PDF (max 5 MB), write a motivation statement (max 300 words), and choose the interview time slots you can attend. Submit one application for each position you apply for.", "opensAt": "2026-09-15T00:00:00+07:00", "closesAt": "2026-10-30T23:59:00+07:00", "interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "positions": [{"id": "p-content", "title": "Content Team Specialist", "shortName": "Content", "department": "Media & Communications", "quota": 3, "description": "Write engaging social media posts, press copy, and campaign narratives.", "requirements": "Strong copywriting skills, familiarity with university channels, creative storytelling"}, {"id": "p-comms", "title": "Communications Officer", "shortName": "Communications", "department": "External Relations", "quota": 2, "description": "Handle announcements, partner outreach and replies on the club’s channels.", "requirements": "Clear written and spoken communication, quick replies, teamwork with other clubs and sponsors"}, {"id": "p-events", "title": "Event Operations Coordinator", "shortName": "Event Operations", "department": "Logistics & Planning", "quota": 5, "description": "Support on-ground logistics, venue booking coordination, and stage management during events.", "requirements": "Teamwork, problem-solving under pressure, on-site event coordination experience"}]}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"campaign": {"id": "sab-2026", "club": "Student Activities Board (SAB)", "name": "SAB Recruitment 2026", "status": "published", "description": "Join our student community and help organize creative campus events, lead multimedia storytelling, and foster campus life across university cohorts.", "instructions": "Fill in your student information, attach your CV as a PDF (max 5 MB), write a motivation statement (max 300 words), and choose the interview time slots you can attend. Submit one application for each position you apply for.", "opensAt": "2026-09-15T00:00:00+07:00", "closesAt": "2026-10-30T23:59:00+07:00", "interviewDate": "2026-11-07", "slotMinutes": 20, "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "positions": [{"id": "p-content", "title": "Content Team Specialist", "shortName": "Content", "department": "Media & Communications", "quota": 3, "description": "Write engaging social media posts, press copy, and campaign narratives.", "requirements": "Strong copywriting skills, familiarity with university channels, creative storytelling"}, {"id": "p-comms", "title": "Communications Officer", "shortName": "Communications", "department": "External Relations", "quota": 2, "description": "Handle announcements, partner outreach and replies on the club’s channels.", "requirements": "Clear written and spoken communication, quick replies, teamwork with other clubs and sponsors"}, {"id": "p-events", "title": "Event Operations Coordinator", "shortName": "Event Operations", "department": "Logistics & Planning", "quota": 5, "description": "Support on-ground logistics, venue booking coordination, and stage management during events.", "requirements": "Teamwork, problem-solving under pressure, on-site event coordination experience"}], "acceptingApplications": true, "closedEarlyAt": null, "locks": {"configuration": false, "interviewDate": true, "interviewWindows": true}}}
```

### A1-E06 Publish current valid values (seed already published)

```http
POST /api/executive/campaigns/sab-2026/publish
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"club": "Student Activities Board (SAB)", "name": "SAB Recruitment 2026", "description": "Join our student community and help organize creative campus events, lead multimedia storytelling, and foster campus life across university cohorts.", "instructions": "Fill in your student information, attach your CV as a PDF (max 5 MB), write a motivation statement (max 300 words), and choose the interview time slots you can attend. Submit one application for each position you apply for.", "opensAt": "2026-09-15T00:00:00+07:00", "closesAt": "2026-10-30T23:59:00+07:00", "interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "positions": [{"id": "p-content", "title": "Content Team Specialist", "shortName": "Content", "department": "Media & Communications", "quota": 3, "description": "Write engaging social media posts, press copy, and campaign narratives.", "requirements": "Strong copywriting skills, familiarity with university channels, creative storytelling"}, {"id": "p-comms", "title": "Communications Officer", "shortName": "Communications", "department": "External Relations", "quota": 2, "description": "Handle announcements, partner outreach and replies on the club’s channels.", "requirements": "Clear written and spoken communication, quick replies, teamwork with other clubs and sponsors"}, {"id": "p-events", "title": "Event Operations Coordinator", "shortName": "Event Operations", "department": "Logistics & Planning", "quota": 5, "description": "Support on-ground logistics, venue booking coordination, and stage management during events.", "requirements": "Teamwork, problem-solving under pressure, on-site event coordination experience"}]}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"campaign": {"id": "sab-2026", "club": "Student Activities Board (SAB)", "name": "SAB Recruitment 2026", "status": "published", "description": "Join our student community and help organize creative campus events, lead multimedia storytelling, and foster campus life across university cohorts.", "instructions": "Fill in your student information, attach your CV as a PDF (max 5 MB), write a motivation statement (max 300 words), and choose the interview time slots you can attend. Submit one application for each position you apply for.", "opensAt": "2026-09-15T00:00:00+07:00", "closesAt": "2026-10-30T23:59:00+07:00", "interviewDate": "2026-11-07", "slotMinutes": 20, "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "positions": [{"id": "p-content", "title": "Content Team Specialist", "shortName": "Content", "department": "Media & Communications", "quota": 3, "description": "Write engaging social media posts, press copy, and campaign narratives.", "requirements": "Strong copywriting skills, familiarity with university channels, creative storytelling"}, {"id": "p-comms", "title": "Communications Officer", "shortName": "Communications", "department": "External Relations", "quota": 2, "description": "Handle announcements, partner outreach and replies on the club’s channels.", "requirements": "Clear written and spoken communication, quick replies, teamwork with other clubs and sponsors"}, {"id": "p-events", "title": "Event Operations Coordinator", "shortName": "Event Operations", "department": "Logistics & Planning", "quota": 5, "description": "Support on-ground logistics, venue booking coordination, and stage management during events.", "requirements": "Teamwork, problem-solving under pressure, on-site event coordination experience"}], "acceptingApplications": true, "closedEarlyAt": null, "locks": {"configuration": false, "interviewDate": true, "interviewWindows": true}}}
```

### A1-E07 Invalid quota, no mutation

```http
POST /api/executive/campaigns/sab-2026/publish
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"club": "Student Activities Board (SAB)", "name": "SAB Recruitment 2026", "description": "Join our student community and help organize creative campus events, lead multimedia storytelling, and foster campus life across university cohorts.", "instructions": "Fill in your student information, attach your CV as a PDF (max 5 MB), write a motivation statement (max 300 words), and choose the interview time slots you can attend. Submit one application for each position you apply for.", "opensAt": "2026-09-15T00:00:00+07:00", "closesAt": "2026-10-30T23:59:00+07:00", "interviewDate": "2026-11-07", "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "positions": [{"id": "p-content", "title": "Content Team Specialist", "shortName": "Content", "department": "Media & Communications", "quota": 3, "description": "Write engaging social media posts, press copy, and campaign narratives.", "requirements": "Strong copywriting skills, familiarity with university channels, creative storytelling"}, {"id": "p-comms", "title": "Communications Officer", "shortName": "Communications", "department": "External Relations", "quota": 0, "description": "Handle announcements, partner outreach and replies on the club’s channels.", "requirements": "Clear written and spoken communication, quick replies, teamwork with other clubs and sponsors"}, {"id": "p-events", "title": "Event Operations Coordinator", "shortName": "Event Operations", "department": "Logistics & Planning", "quota": 5, "description": "Support on-ground logistics, venue booking coordination, and stage management during events.", "requirements": "Teamwork, problem-solving under pressure, on-site event coordination experience"}]}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Some fields are not valid.", "fields": {"positions[1].quota": "Enter a positive whole-number quota."}}}
```

### A1-E08 No token

```http
GET /api/executive/campaigns/sab-2026
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHENTICATED", "message": "Sign in first."}}
```

### A1-E09 Applicant denied

```http
GET /api/executive/campaigns/sab-2026
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Your role may not do this."}}
```

### A1-E10 Close transition — separate lifecycle phase, NOT before file 04

```http
POST /api/executive/campaigns/sab-2026/close-applications
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"campaign": {"id": "sab-2026", "club": "Student Activities Board (SAB)", "name": "SAB Recruitment 2026", "status": "published", "description": "Join our student community and help organize creative campus events, lead multimedia storytelling, and foster campus life across university cohorts.", "instructions": "Fill in your student information, attach your CV as a PDF (max 5 MB), write a motivation statement (max 300 words), and choose the interview time slots you can attend. Submit one application for each position you apply for.", "opensAt": "2026-09-15T00:00:00+07:00", "closesAt": "2026-10-30T23:59:00+07:00", "interviewDate": "2026-11-07", "slotMinutes": 20, "interviewWindows": [{"id": "w-0900", "start": "2026-11-07T09:00:00+07:00", "end": "2026-11-07T09:20:00+07:00"}, {"id": "w-0920", "start": "2026-11-07T09:20:00+07:00", "end": "2026-11-07T09:40:00+07:00"}, {"id": "w-0940", "start": "2026-11-07T09:40:00+07:00", "end": "2026-11-07T10:00:00+07:00"}, {"id": "w-1000", "start": "2026-11-07T10:00:00+07:00", "end": "2026-11-07T10:20:00+07:00"}, {"id": "w-1020", "start": "2026-11-07T10:20:00+07:00", "end": "2026-11-07T10:40:00+07:00"}, {"id": "w-1040", "start": "2026-11-07T10:40:00+07:00", "end": "2026-11-07T11:00:00+07:00"}, {"id": "w-1100", "start": "2026-11-07T11:00:00+07:00", "end": "2026-11-07T11:20:00+07:00"}, {"id": "w-1120", "start": "2026-11-07T11:20:00+07:00", "end": "2026-11-07T11:40:00+07:00"}, {"id": "w-1140", "start": "2026-11-07T11:40:00+07:00", "end": "2026-11-07T12:00:00+07:00"}], "positions": [{"id": "p-content", "title": "Content Team Specialist", "shortName": "Content", "department": "Media & Communications", "quota": 3, "description": "Write engaging social media posts, press copy, and campaign narratives.", "requirements": "Strong copywriting skills, familiarity with university channels, creative storytelling"}, {"id": "p-comms", "title": "Communications Officer", "shortName": "Communications", "department": "External Relations", "quota": 2, "description": "Handle announcements, partner outreach and replies on the club’s channels.", "requirements": "Clear written and spoken communication, quick replies, teamwork with other clubs and sponsors"}, {"id": "p-events", "title": "Event Operations Coordinator", "shortName": "Event Operations", "department": "Logistics & Planning", "quota": 5, "description": "Support on-ground logistics, venue booking coordination, and stage management during events.", "requirements": "Teamwork, problem-solving under pressure, on-site event coordination experience"}], "acceptingApplications": false, "closedEarlyAt": "2026-10-20T10:00:00+07:00", "locks": {"configuration": false, "interviewDate": true, "interviewWindows": true}}}
```

## Changes

- 2026-11-21: personal draft for review; no approved wire contract or implementation introduced.
