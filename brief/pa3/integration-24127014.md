# Integration review — Anh, Son and Minh (2026-11-21)

Status: proposals and review findings, not team decisions. Owner of this note: Anh (24127014). Compared main 85c3b02, Son prep branch 4fa1d25 / PR #26, and local A1/A2 drafts. Son's files were read from the remote branch; not merged or edited.

## Dependencies and recommended actions

| Topic | Observed source | Proposed resolution | Owner / decision |
|---|---|---|---|
| Campaign/window reads (Son D3) | S1 validates campaignId, positionId and at least three distinct windowIds from the seed; no read API yet | A1 public detail supplies stable position IDs, offered window IDs, dates and a server-derived acceptingApplications flag. Read wrapper proposed as {campaign}; list as {items}. | Anh proposes; Son reviews C5 consumption; Minh registers index |
| Clock (D3 and S2) | clock.json is 2026-10-20, but POST assessment requires now >= interview end on 2026-11-07 | Keep one authoritative server clock. Define explicit reproducible phases for open applications, closed scheduling and completed interviews before approving examples. Do not trust browser timestamps or use host time conditionally. | All three; changes to shared mock infrastructure belong to Minh |
| Close ordering | Minh proposes Close at end of 02; Son's 04 includes successful creation A13 at the open seed time | Do NOT close in 02 during the shared normal sequence. Recommended: formal Close endpoint remains owned by A1, but its executed lifecycle example appears at the agreed transition after 04, with coverage/index agreement from Minh. Exact placement must be verified against checker traversal. | Anh/Minh/Son approve before moving drafts into docs/api |
| Open-state scheduling error | Minh's 05 wants an open-campaign failure before a later success; earlier close would invalidate that first expectation | First confirm policy: business description 4.4 permits draft scheduling once Shortlisted exists; BR-13 requires closing for CONFIRMATION. A blanket 409 for draft generation while open is not established by those rules. Reconcile 05's proposed guard with the brief before testing it. | Minh; PO only if sources leave a question |
| A08 unschedulable | A08 offers 11:00–12:00; assigned interviewer availability ends at 11:00 | Initially Unassigned is correct. Explicitly extend/reassign availability through approved C4 operation, then regenerate/revalidate, rather than bypassing BR-10 during manual assignment. | Anh proposes setup repair; Minh confirms draft invalidation behavior; Son rechecks lifecycle examples |
| Qualification versus assignment (Son D8/S2) | interviewers.json qualifies a user for a position; S2 requires a particular Confirmed interview | A2 returns qualified interviewer IDs/availability only. 05 must supply canonical interview identity and application/interviewer relation; qualification never grants CV access. | Minh adapter; Son permission checks; Anh preserves IDs |
| C6 visibility (Son D9) | Son selects null interview/result until canonical Confirmed/published state | A1/A2 must not fabricate interview results or expose draft appointments. Keep schedule/results ownership with Minh. | Son + Minh |
| First-application locks | Seed already has 12 applications; Q-03 locks interview date/windows | Preserve these IDs and values; test rejected changes separately. Confirm slotMinutes/room/availability edit rules before implementing A2 mutation with an existing draft. | Anh + Minh; PO if needed |
| Draft/Publish demo | Seed is already published with applications | Define safe C3 scenario without deleting seed applications, silently demoting public state, or adding a second campaign. A1's unchanged publish example does not prove initial draft-to-published behavior. | Team decision |

## Required example-state walkthrough

The tool visits API files in alphabetical order, each top to bottom, on one fresh mock. It does not restart or reset state between files. Track these phases explicitly:

1. 01 auth: obtain/validate demo tokens.
2. 02/03: read seed campaign/setup, invalid Publish/Setup inputs and safe edits that retain IDs/time and open acceptance. Do not close yet.
3. 04: Son creates A13 for studentA/p-events, checks duplicate/privacy/filters and reviews pending records. Preserve A01/A02. Son's chosen example IDs and counts must be checked against the state entering 05.
4. Transition: Close through the agreed A1 API, resolve valid setup inputs for A08 if allowed, and reconcile schedule-generation policy.
5. 05: create/repair/confirm schedule using canonical IDs; do not place interviews outside participant availability. Confirmed configuration becomes read-only.
6. 06: before-end and after-end assessment checks need distinct clock states. A static October clock cannot support successful November post-interview assessment. Agree a supported deterministic lifecycle harness or approved scenario before implementation. No proposed clock-control endpoint/header is silently added by this prep.
7. 07: final decisions/publication consume 05/06 data and do not retroactively alter application identities.

These phases are NOT executable proof. Run the checker on a fresh implemented mock after the owners settle chronology. Do not relabel static validation as API PASS.

## Review requests for the prep branch

- Son: confirm public {campaign}/{items} shape and windowIds compatibility with D3; review indexed field mapping; share feedback on A08 and the open-phase order.
- Minh: confirm paths/index publication, shared clock/phase strategy, schedule state and canonical IDs; revisit open-generation rejection and out-of-availability manual assignment against the business rules.
- Anh: finalize 02/03 only after those decisions; contract commit must precede A3 mock commit and A4–A6 frontend commits.

No shared file, Son contract, mock data, or frontend source was edited to resolve these questions unilaterally. No answer is labeled PO-approved unless already cited in FRONTEND.md.
