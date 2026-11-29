# X1 C5/C6 cross-check — Pham Nhut Anh (24127014)

Date: 27 November 2026. Issue #48. Tested exact main **64df2897a0b6131a10a4de291caaac3a3b0be7c3**, after S4 #79 merged. This is a partial X1 report; C7/C10 and the complete C1-C11 UI lifecycle remain pending.

## Environment and reproducibility

Used a clean detached checkout at C:/Users/admin/AppData/Local/Temp/clubflow-x1-main-27. `npm ci`, `npm run build` and `npm run lint` passed; lint retains three existing shared warnings (two Fast Refresh exports, one set-state-in-effect). Production preview ran through the installed Vite Node entry point on port 5194. Chromium used the locally installed Chrome; the application browser blocked all non-localhost network. No dependency, production routing adapter, seed override, contract, mock or lecturer-tool change was made.

`evidence/x1/c5-c6-check.cjs` runs from the pinned checkout against its built preview, starts fresh actual mock servers on available ports, and forwards original API methods/body bytes. Set `PLAYWRIGHT_MODULE` to an existing Playwright module, `CHROME_BIN` if needed, `PREVIEW_URL`, and `OUT_DIR` outside the repository. `CHECK_FILTER` optionally reruns selected groups. Request logs are saved before each server stops. The final record combines the passing main run with corrected targeted reruns; it does not hide the earlier harness/preparation failures.

Evidence directory: [c5-c6-2026-11-27](evidence/x1/c5-c6-2026-11-27/summary.json).

## Results on actual main

| Area | Observed result |
|---|---|
| History | First S4 UI commit 049e107 is an ancestor of main; its parent contains the application contract, S3 module and invoked createApplicationRoutes registration. Contract/mock precede frontend. |
| Direct routes/layout | Actual C5, C6 list and C6 A01 detail opened directly and after reload at 360/768/1280. One h1, no page overflow, standalone links/buttons at least 44 px, no page JavaScript errors. Screenshots retained. |
| Resource loading | One campaign GET and one profile GET for C5; one applications GET for C6 list; one application GET for detail. |
| Missing prerequisites/access | Missing C5 query shows Choose a campaign position; unknown position explains unavailability. Applicant opening another applicant's A03 receives 403 with a visible error/Retry. |
| Client boundaries | Missing/invalid PDF, wrong file type, false PDF header, 5 MB + 1 byte, 301 words and two windows blocked before POST. Inline errors have ARIA associations; correcting fields clears their validation. |
| Exact accepted boundaries | Real submission with 300 words and a 5,242,880-byte PDF returns 201. Two synchronous requestSubmit calls yield one POST. Edited contact is application-specific; account profile and original A01/A02 remain unchanged. |
| CV | The created application's real C6 download uses the authenticated API helper and equals the entire uploaded PDF byte-for-byte. |
| Retained input/error mapping | Explicit injected first 400 and 500 client probes preserve File, contact, statement and three selections. The 400 email error is attached to its field. These are transport/field-mapping probes, not claims that normal mock generated those errors. |
| Duplicate | Actual duplicate Content POST returns 409; lookup resolves A01 and its actual detail route. |
| Closed intake | Close after the form loads causes a real 409 with retained input/File; opening the closed form directly explains the state and disables submit. |
| Four mock modes | Normal, slow/loading, error/Retry and empty checked on C5/C6 list/detail. Retry reloads only failed resources, without document navigation. Empty mode empties the collection; seed A01 detail remains available by the existing mock behavior, rather than an invented 404 requirement. |
| Auth | Anonymous C5 sign-in returns with both query IDs intact. The Student A, int-content and int-comms sign-in flows work. All six wrong-role home URL pairs return to the current role's home. |
| Privacy/lifecycle | Actual API preparation completes screening, extends availability, generates and confirms the schedule, saves independent decisions and publishes. C6 hides draft interviews/private note/unpublished decisions, shows Confirmed room/time, and finally shows A01 Pass and A02 Fail independently. Preparation used APIs; it is not full C7/C10 UI acceptance. |
| Rendered HTML | Actual rendered C5, C6 list and C6 detail were uploaded through the W3C Nu browser validator. Each reported zero errors and zero warnings. HTML, browser result text and screenshots retained. External access was enabled only in this separate validator browser. |
| Fresh contracts | Unchanged lecturer checker against a separately fresh normal server: 146/146 examples, 33/33 endpoint coverage, exit 0. Checker and request logs retained. |

## Harness corrections and evidence integrity

The initial availability selector matched all nine checkboxes; narrowed the test selection. The retained-contact expectation initially missed a deliberate test edit. The empty-detail expectation incorrectly demanded 404; actual empty mode retains seeded detail. A Windows input encoding issue corrupted a middle-dot heading matcher; replaced it with the actual heading pattern. Lifecycle confirmation initially returned the correct 409 because A12 was Pending Review; completed that screening through the existing API before retrying. None required product edits or relaxed an actual rubric rule.

The main-run JSON preserves its two remaining failed harness/preparation groups; the tail JSON reruns those groups successfully. Explicit retention/privacy assertions are recorded in an additional targeted run. No failed candidate output is relabeled as a completed product run. Historical checks from unmerged combined branches are not used as main X1 evidence.

## Remaining work

Keep #48 open. Run C7 after #80 merges and C10 after #81's requested fix is approved/merged, pinning the new main SHA. Add their mode/width/form/prerequisite/HTML evidence, report defects to the owner for a separate fix PR, then finish the complete UI lifecycle. C1 #75 has a separate final peer-review request; post-merge C1/X3 acceptance belongs to that sequence. This report does not close another member's issue or authorize their PR merge.

## Follow-up — 2026-11-29

C7 and C10 have merged. All remaining independent X1 runtime checks and the actual-main UI lifecycle are now recorded in [X1 completion](X1-completion-24127014.md), pinned to main 282a479. This supersedes the remaining-work status above; the 27 November evidence remains historical and unchanged.
