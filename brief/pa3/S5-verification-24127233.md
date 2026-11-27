# S5/C7 verification — 26 November 2026

> 27 November update: the routes are registered on this branch. The old candidate/integration-blocker account below is historical. See [current production follow-up](S5-completion-24127233.md) for the review fix, actual production checks and remaining main-conflict/approval gates.


**Owned implementation: PASS. Production integration: BLOCKED (Minh).** C7 is implemented on `review/38-application-screening`, based on fetched main `b7ae780`, and published in [Draft PR #80](https://github.com/NguyenTienMinh2510/clubflow/pull/80), implementation commit `390fb1c`. Minh's review has been requested and read back. Production `App.jsx` does not register C7; the actual production preview was opened and showed Page not found. Keep the PR Draft until Minh applies the routing/navigation/FRONTEND handoff and verifies the real integration.

## Evidence boundaries

| Environment | Evidence and scope |
|---|---|
| Actual production build | `npm.cmd --prefix client run build` PASS; actual preview C7 route is not found. This is an integration blocker, not C7 runtime acceptance. |
| Temporary candidate | Copied current client, imported C7, registered the Executive route and Applications header link in the copy only. Built and tested its `dist` through Vite preview at 4188, using the actual integrated `mock/server.mjs` on 3108. No production/shared file was changed. |
| Normal/slow/error/empty | Actual integrated server and original seeds. Error→normal restarts server then clicks Retry, without document navigation. Empty discovery correctly shows no campaign and zero counters. |
| Prepared seed | Separate copied integrated mock with only A01.status changed from shortlisted to submitted, to exercise literal “Shortlist A01 leaves A02 unchanged.” Also rejected A12 with a public reason. Original repository mock/seeds remain unchanged. |
| Injected responses | Browser interceptions for note 400, concurrent-lock 409, list/statistics/detail/CV/CSV 500, and delayed A01 detail. These verify UI behavior, not actual server error-generation rules. |
| Scoped empty | Only campaign discovery was injected with the earlier actual campaign reply, because real empty mode removes that collection. List, statistics and header-only CSV remained actual empty-mode API responses. |
| Confirmed | Fresh original integrated mock traversed the unchanged lecturer checker, 146/146 PASS, 33/33 endpoint coverage; the resulting real Confirmed schedule disabled C7 note edits. No injected lock was used for this case. |

## Results

- **PASS — 3 Node tests:** exact list/statistics/CSV query semantics, safe direct-URL paging/sorting and opaque IDs, Unicode code-point boundaries (2,000-note/500-reason) and search normalization.
- **PASS — 16 browser scenarios:** see `evidence/s5/checks.json`; no uncaught page errors. Real sign-in returns to the original C7 URL. Applicant and Interviewer redirect before any C7 campaign/application reads.
- **PASS — list/search/filter/sort/page/statistics/CSV:** initial load has exactly four distinct resource requests (campaigns, schedule, list, statistics); typing Nguyen emits one debounced list request and one statistics request. CSV matches the server's filtered/sorted export and excludes paging/private fields. Distinct applicant counts match API values across the filtered relation.
- **PASS — drawer/CV/notes/screening:** protected PDF becomes a local Blob URL and opens through a real link/iframe. Internal note saves from the reply, renders literal text and does not affect A02. A12 Shortlist and prepared A01 Shortlist do not affect A02. Reject stores only its explicit public reason. Duplicate clicks send one PATCH. Validation prevents invalid requests; an empty filtered list after screening updates immediately. Retained query context includes search, sorting and page 2 after closing details.
- **PASS — failure behavior:** loading, API error with Retry, no matching data, no campaign, 400 beside the note with its unsaved text retained, 409 write lock with no automatic mutation retry, individual binary/read retries and delayed old detail cancellation. All resources use the single shared `api()` helper.
- **PASS — responsive and keyboard:** direct open and reload of the candidate detail/list at 360/768/1280; no document horizontal overflow or list/drawer intersection; table scrolls in its own region. Visible buttons/standalone action links are at least 44 px. Enter opens details, focus moves to its heading, Escape closes, focus returns to the originating row. One h1, labelled inputs, semantic table/aside/nav and text status badges. Reduced-motion preference exercised through existing MotionConfig.
- **PASS — C8 compatibility:** real Link reaches existing `/executive/schedule` and actual C8 heading. No new C8 query contract or gating on filtered counts; draft scheduling is allowed before all applications are reviewed, per contract 05.
- **PASS — contracts/regression:** fresh actual mock, unchanged `tools/contract-check.mjs`, 146/146 examples and 33/33 endpoint coverage. Full normal request log retained. No unrelated frontend phase or X2 cross-check was run.
- **PASS — lint:** exit 0. Three existing shared-file warnings remain (two `only-export-components` in auth.jsx, one `set-state-in-effect` in useApi.js); no C7 warnings.
- **PASS — ownership/diff:** `git diff -- docs/api mock` empty; no edits to shared App/auth/API/layout/styles/package/config/FRONTEND files. No added dependency, mock change or contract change.
- **BLOCKED — production C7 route/header/home/Routes documentation:** Minh must apply `S5-routing-handoff-24127233.md` and verify the registered production routes before final acceptance/Ready. Actual production route currently shows not-found.
- **NOT RUN — full C1–C11/X1/X2 and external W3C validation:** outside this bounded S5 implementation. Anh owns X1 after merge; no cross-check or full-flow completion is claimed.

Screenshots `candidate-c7-360.png`, `candidate-c7-768.png`, `candidate-c7-1280.png` show the temporary candidate. Visually inspected the 360 and 1280 captures; geometry/target checks cover all three sizes. The inherited shared footer remains outside Son's ownership.

## Findings corrected

The first empty-mode check found that a requested campaignId with an empty campaign collection produced “Campaign unavailable” instead of the intended “No published campaign.” Corrected the title condition and repeated the real empty-mode check. Added adjacent filter-field errors and made Close details visibly disabled while a mutation is pending. Initial lint findings in owned code were removed; shared warnings were left to their owner. Test-only fixes waited for React's drawer removal before asserting focus and recognized already-terminated child processes during cleanup. Temporary credential/shell helpers were corrected without printing or persisting credentials.

## Reproduce

```powershell
npm.cmd --prefix client run build
npm.cmd --prefix client run lint
node --test client/test/screening-query.test.mjs
# Point to an existing Playwright installation; do not add a project dependency.
$env:PLAYWRIGHT_MODULE = '<absolute path to existing playwright package>'
node client/test/screening-browser.cjs
```

The browser runner uses installed Edge, creates only ignored `.playwright-mcp/s5-*` candidate/fixture copies, builds the candidate, starts/stops isolated servers and writes evidence. Ports 3108/4188/4189 must be free. It never patches production `App.jsx`. Evidence names explicitly distinguish candidate, prepared seed and injected failures.
