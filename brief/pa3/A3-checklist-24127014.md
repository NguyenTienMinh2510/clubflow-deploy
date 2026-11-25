# A3 verification plan and integration audit — Anh (24127014)

Date: 2026-11-22. Issue #30. Status: preparation only; no mock routes implemented and no A3 test PASS claimed.

## Entry gate and exact revisions inspected

- main b47e4d0; A1 PR #56 df98a72; A2 PR #57 ae17687.
- Minh: #52 4ceed0a; #53 e0dee37; #54 5c23deb; #55 5adce41. These heads had not changed at this check, so previous runtime/build tests were not repeated without a new revision.
- #56/#57 had no peer review/comment yet. Issue #30 requires #28/#29 merged before implementing A3. Coordinator owns shared mock routing/helpers and API index; campaign/setup handlers are Anh's task, but coordinate shared-file edits with Minh to avoid conflicting with M4.
- This plan does not authorize test-only production endpoints, client time override, rewriting other owners' contracts or suppressing validation.

## Static integration findings

| ID | Finding and evidence | Impact | Required next action |
|---|---|---|---|
| INT-01 | Main 06 uses fixture I01/I02/I03/I04 and 2026-11-07 10:00; PR52 schedule supplies I-A01 etc and transitions clock to 12:00 after Confirm | Detail IDs, times and future-interview rejection expectations cannot simply be replayed unchanged in one run | Son reconciles 06 with accepted 05 IDs/clock, preserving an isolated pre-end boundary test. Do not add a hidden clock override in A3 |
| INT-02 | Main 04 has a PATCH A12/screening -> shortlisted example; initial seed has 8 shortlisted, 12 applications and 11 distinct applicants | PR52's nine-shortlisted premise is consistent with A12 transition; new A13 submission should be rejected by 04 before scheduling | Verify resulting records and counts on real mock; never assume count from a successful static parse |
| INT-03 | A1 success Close is deliberately in 05, not 02 | 04 can submit while open; moving Close earlier would break it | Obtain coordinator approval and align old issue #28 placement sentence with actual sequence |
| INT-04 | M4 generate selects all db.rooms; PATCH validates room membership in db.rooms, not campaign-selected roomIds | C4 can select only r-a but schedule may still use r-b/r-c, violating the setup read/write contract | Minh changes schedule generation/edit validation to honor saved selection (and empty selection), preserving room catalogue. A3 must not filter/delete db.rooms to fake correctness |
| INT-05 | A2 permits 15/20/30 while candidate windows can remain 20 minutes; current M4 generator takes existing window boundaries | Requested appointment duration may not equal generated end-start | Coordinate slot generation/fit semantics with Minh; measure every interval, do not only check params.slotMinutes |
| INT-06 | #52/#54 confirmation guards lack pending submitted records/complete Shortlisted coverage | All schedule rows Proposed is not sufficient for BR-13 | Existing request-changes reviews remain unresolved; verify after Minh updates |
| INT-07 | #55 logout/login failure previously reproduced, no new head | Role-home integration remains unsafe for sequential demo accounts | Wait for changed revision and rerun minimal Executive -> signout -> Applicant reproduction |

## Repeatable test setup

1. Use a dedicated worktree/branch with approved contracts and coordinated mock code. Record HEAD, mode and port. Do not run against another member's in-progress server.
2. Start a fresh mock for the full sequence. Restart resets in-memory state. Sign in through existing auth to obtain tokens; never add a new role/body bypass.
3. Execute the teacher checker with --base and --repo targeting the actual approved source. Run full docs/api sequence for integration; --only 02/03 can isolate failures but cannot establish 01–07 success.
4. Record checker exit code, exact FAIL/PASS lines, request counts and response bodies. Expected negative requests (400/401/403/404/409) PASS only when the actual answer matches the example.
5. Use fresh separate runs for lifecycle boundaries that cannot coexist in normal file order (unpublished campaign, first application absent, already Confirmed, pre-end interview). Agree fixture preparation with owners; do not silently alter seed or production behavior.

## A3 test matrix — pending execution

All rows below are planned, not results. Paths and exact messages follow the approved 02/03, not this checklist if review changes the contract.

| ID | Action / input | Expected assertion |
|---|---|---|
| C01 | Public campaign list and detail | Named wrapper, correct campaign, stable position/window IDs; no internal data |
| C02 | Read draft as public | Draft excluded from list; detail denial per contract; no draft field leak |
| C03 | Executive draft save with incomplete text | Working draft stored; public remains last published data |
| C04 | Preview unsaved edits | Preview reflects payload; neither public nor saved draft mutated |
| C05 | Publish complete valid data | Public updated atomically; IDs/linked applications preserved |
| C06 | Blank name plus invalid positions[1].quota | Both indexed field errors; no partial update |
| C07 | Quota 0/-1/1.5/"3"/null on Publish | 400; quota 1 accepted in a non-destructive case |
| C08 | opensAt >= closesAt; malformed dates | Correct 400 fields; no NaN/date rollover acceptance |
| C09 | UTC+7 opening boundary | now==opensAt accepts; immediately before does not |
| C10 | UTC+7 closing boundary | now==closesAt refuses; immediately before accepts; date-only UI normalization checked separately |
| C11 | Remove position referenced by A01/A02 | 409; both application/position references unchanged |
| C12 | Edit locked interview date/window IDs | 409 after first valid application; equal unchanged values accepted |
| C13 | Early close then repeat close | closedEarlyAt set by now(); repeat preserves original; closesAt and applications unchanged |
| C14 | Close unauthorized, draft, confirmed | Proper 401/403/409 with no side effect |
| C15 | Each protected endpoint without token / wrong role | Correct denial; no draft/setup leakage |
| C16 | Unknown campaign; malformed JSON / wrong object | 404 or 400 per contract; process does not crash |
| S01 | Read setup/interviewer/room catalogues | Safe fields, named wrappers; userId-to-interviewerId mapping correct |
| S02 | Save unchanged full setup | Canonical response; no duplicate assignments; all unrelated data retained |
| S03 | slotMinutes 15/20/30 and invalid 25/"20"/fraction | Valid values persist; invalid types/values produce fields.slotMinutes |
| S04 | Duplicate/unknown room ID | Indexed 400; room catalogue never edited by selection |
| S05 | Select r-a only, generate schedule | All assigned rooms in {r-a}; conflicts/Unassigned handled honestly |
| S06 | Empty selected rooms | No assignment to unselected rooms; Unassigned reason identifies lack of room |
| S07 | Applicant user as interviewer; unknown position | Indexed 400, no partial mutation |
| S08 | Availability end<=start, wrong date, overlap | Indexed messages; adjacent valid intervals accepted |
| S09 | One interviewer for multiple positions | Preserve all qualifications; no inferred CV assignment rights |
| S10 | A08 before repair | No valid 20-minute interviewer overlap, so Unassigned |
| S11 | Explicitly extend int-events until 11:20 | Save allowed under accepted draft policy; A08 can fit 11:00–11:20 after schedule revalidation |
| S12 | Shrink/reassign while schedule draft exists | Accepted draft policy enforced; never silently retain an invalid Proposed row |
| S13 | Setup write after Confirmed | 409; setup/schedule/application state unchanged |
| S14 | 15/30-minute generation | Every end-start equals selected slotMinutes; fits actual participant availability/windows |
| I01 | Whole ordered sequence 01->07 | 04 creates/reviews A13 and shortlists A12; 05 closes/repairs/confirms; 06 uses canonical interview IDs/time; 07 publishes |
| I02 | A01/A02 throughout sequence | Independent application decisions; overlap checked by same applicant identity |
| I03 | Confirm with pending application or missing Shortlisted row | 409 naming actionable condition; no clock advance/lock on failure |
| I04 | Confirm valid schedule | Configuration locked; now() advances per approved time contract only on success |
| I05 | Stop/restart | Seed restored; no hidden state surviving or files mutated |

## Four modes

- normal: execute success and expected-negative API cases; no repeated read request while idle.
- slow: verify approximately 2-second server delay; form/UI tests later must preserve input and prevent duplicate submit; A3 only establishes API behavior/logs.
- error: matched business routes return shared 500; sign-in exception remains; failed writes do not mutate state. Never test authorization semantics under an error override and call that a role test.
- empty: resource lists and nested lists are []; permitted single campaign/setup objects remain objects; scheduling counts derive from empty rows. Persistence tests must distinguish response empty projection from actual stored writes; mode must not silently erase seed data unless contract explicitly specifies it.

## Evidence record template

For each actual run record: revision(s), fresh/reused state, mode/port, command/request, expected/actual status/body, invariant after failure, exit code and owner of any fix. Leave status PENDING until executed. Static JSON parsing proves syntax only, not authorization, schema completeness, state sequencing or network behavior.

No test framework or npm dependency is added. The teacher's checker and built-in Node HTTP/fetch are sufficient for API checks; browser testing belongs to A4–A6 and X1 afterward.

## 2026-11-24 update — supersedes revision-dependent findings above

Preparation only. Main inspected: 3b9ed83. A1 head 0a513d5; A2 head e4afa07. Neither contract is merged. #56 needs peer re-review after the assigned-position fix; #57 also changed after its earlier approval, so the new head needs review. Sơn's D3/window-ID check remains pending. Minh registered A2 endpoints at f45a61c on its branch; shared 02 endpoint registration remains Minh's responsibility. Do not start A3 until both contract issues merge.

Historical findings INT-05/06/07 are not current unresolved bugs in their original form: the 22 Nov review verified duration/confirmation fixes in #52/#54 and sign-out/sign-in repair in #55, now merged as 9ec90d3. That scoped verification was not a full 01–07 contract run. INT-04 (room selection in M4) remains pending. #63 separately requires wrong-role URLs to automatically redirect home; the existing Forbidden screen is insufficient under the teacher's added instruction. Do not repeat the earlier test result as proof of this new requirement.

Additional planned cases, all PENDING (not executed):

| ID | Request/scenario | Required result |
|---|---|---|
| C17 | No-application fixture: capture C3 A, save setup B, read public/Executive | Both projections use B; saved/public content remains as specified |
| C18 | Stale A assertions to Draft, Preview and Publish | Each 409; deep equality of all stored resources; no overwritten setup |
| C19 | Reload B and explicitly retry unchanged content edits | 200; content retained, all setup fields still B |
| C20 | Isolated assigned p-spare with zero applications; Publish omits it | Exact assignment-reference 409 without fields; public/draft/setup/apps unchanged |
| C21 | Explicit C4 unassignment then same Publish | 200; p-spare removed; every remaining assignment ID resolves |
| C22 | Initial unpublished persisted draft with an assigned position; PUT draft omits it | Same assignment-reference 409 and unchanged state |
| S15 | Published campaign: save new draft-only row; assign returned ID in C4 | Indexed 400; setup unchanged; no union of catalogues |
| S16 | Publish new row, then assign it in C4 | 200; assignment references published stable ID |
| S17 | Preview-only row | No persisted/selectable ID; C4 cannot assign it |

Fixture sources after A1 merge: C3-C4-public-24127014.json and C3-C4-position-reference-24127014.json under brief/pa3/fixtures/. Use isolated in-memory fixtures; never add reset/clock-control production routes or alter the default 12 applications merely to reach a test state. Capture complete before/after resources for each rejected write, not just counts.

### Implementation batches once the gate opens

1. Merge latest main into this published branch using merge, retaining all personal brief/log entries. Inspect the accepted 02/03 revisions and shared mock integration points before editing.
2. Implement only campaign handlers/projections/validation; commit with actual HTTP results. Public/draft content and canonical setup are distinct; retain stable IDs and all existing application links.
3. Implement setup handlers and canonical selection/assignment persistence; commit separately with actual HTTP results. Do not edit Minh's schedule handlers to hide consumer failures.
4. Fresh mock: run the teacher checker against every contract on main, capture own 02/03 results and report cross-owner failures precisely. Exercise normal/slow/error/empty and isolated state/reference regressions. Commit evidence and fixes in related batches.
5. Open PR closing #30 with exact tested revisions, checker output, mode results and remaining integration limits. Request Sơn review; merge only after required approval. A4/A5/A6 implementation then follows, each on its own issue branch.

A4–A6 verification must use built client/dist via preview, direct URLs and reload at 360/768/1280, visible labels, indexed server errors with retained input, one request per load, Retry without document reload, and role guards matching #63. Give Minh route records as path | role | step | endpoint for the shared router/FRONTEND update; do not silently edit his shared files.
