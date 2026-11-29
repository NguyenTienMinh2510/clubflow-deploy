# S6 / C10 verification — issue #39

> 27 November update: the routes are registered on this branch. The old candidate/integration-blocker account below is historical. See [current production follow-up](S6-completion-24127233.md) for the review fix, actual production checks and remaining main-conflict/approval gates.


Date: 26 November 2026 (UTC+7). Baseline: fetched `origin/main` at `b7ae780`.
Implementation owner: Nguyễn Trường Sơn (24127233).

## Integration boundary

**Production integration: BLOCKED.** Minh owns App.jsx, navigation and FRONTEND.md;
none was changed. The production build succeeds but does not register C10.
The exact integration is in [the handoff](S6-routing-handoff-24127233.md).
Draft publication is not completion of production-route acceptance.

**Candidate integration:** an ignored copy of the client adds only the handoff's
two imports, two guarded routes, header link and home link. It is built with
Vite and exercised through `vite preview`, with `/api` forwarded to the real
integrated mock. No fixture is embedded in the frontend. The candidate includes
the current shared main infrastructure, without unmerged S4/S5 code.

**Original mock:** original handlers and seed, normal/slow/error/empty modes.
Preparation uses actual setup/screening/close/generate/confirm APIs. In the
normal browser scenario, Event Operations also receives Content qualification
through the setup API, while I-A01 remains assigned to Content; its denied
detail/CV/assessment proves eligibility is not assignment.

**Isolated clock copy:** original handlers/seed and API preparation; only the
copied server's authoritative post-Confirm clock reads a controlled JSON file.
09:59:59 at I-A07's 10:00 end rejects, exactly 10:00 accepts. Changing browser
Date.now to 2099 does not authorize an early submission. No production file,
test endpoint or browser time assumption is introduced.

**Isolated mode-selector copy:** original handlers/seed, same API preparation;
only MODE selection can change through a local file, preserving the Confirmed
schedule across normal/slow/error/empty transitions. These checks supplement
the actual four fixed-mode server runs and are labelled separately.

**Injected UI responses:** selected 400 field maps, a 403 CV refusal, a 500
uncertain submit/read and a delayed detail request. They test UI handling, not
backend authorization/validation. The matching real 400/403/409 cases also run.

## Checks

| Check | Result | Evidence / scope |
|---|---|---|
| Owned validation tests | PASS, 3/3 | `node --test client/test/interview-assessment.test.mjs`: trim/whitespace, omitted and partial optional fields, 1/5 bounds, fractions/range/recommendation rejection, Vietnam time |
| Relevant mock regressions | PASS, 19/19 | `node --test mock/test/applications-assessments.test.mjs`; includes assignment/privacy, time failure, exact-end, concurrent uniqueness, per-application joins and mode behavior |
| Production build | PASS | `npm --prefix client run build`; C10 registration remains blocked |
| Lint | PASS | `npm --prefix client run lint`; three existing warnings in shared auth/useApi, none in owned files |
| Candidate build | PASS | `evidence/s6/candidate-build.txt`; final candidate rebuilt for the final form checks |
| Browser/API verification scenarios | PASS, 22/22 | `evidence/s6/checks.json`; includes the fresh checker and observation of the production blocker, not 22 independent browser-only tests |
| Fresh full contract traversal | PASS, 146/146; 33/33 endpoint coverage | `evidence/s6/contracts.json`, `contract-check.txt`, `contracts-requests.log`; independent fresh original mock, not browser-mutated state |
| Shared/contracts/mock ownership | PASS | `git diff -- docs/api mock` empty; no App/auth/API/styles/config/package edit |
| Production C10 route/navigation acceptance | BLOCKED | Minh must integrate the exact handoff and repeat checks on actual `client/dist` |
| Full C1–C11 production flow | NOT RUN | Unmerged shared integration and other screens are outside this owned candidate |
| X1 | NOT RUN | Anh after merge |
| X2 | BLOCKED / NOT RUN | Read-only readiness check: #49 remains OPEN, prerequisites #46 (C9) and #47 (C11) OPEN; #44/#45/#63 CLOSED. Execution is explicitly excluded |

The browser runner checks actual assignment list/detail, no draft leakage,
wrong-role/same-position-unassigned/wrong-department denial, missing-resource
privacy, authorized CV download byte equality with the protected API response,
and unauthorized CV denial. It checks required/live validation, 400 field
accessibility, comment-only and partial optional assessment submissions,
immediate duplicate-click locking, A01/A02 isolation, existing reads, list flag
refresh after navigation, and a real duplicate race with another session.

It also checks independent CV retry, uncertain-response reconciliation before
another POST, stale detail cancellation, sign-in return, wrong-role redirect
before any C10 API request, role-only navigation, reduced motion, direct
list/detail reload and keyboard interaction at 360/768/1280. Page overflow,
one h1, visible labels, correction focus and 44px targets are checked. Candidate
screenshots are retained; the 360/1280 detail and 768 list captures were visually
inspected. The clock/mode copies exercise before-end/exact-end, pending writes,
error recovery and an authorized empty-mode detail object.

## Findings and corrections

- The initial runner waited for the protected detail heading before signing in;
  corrected it to wait for SignIn first. It also used `decision` instead of the
  screening contract's `status` during setup; the real 400 identified the error.
- The initial CV assertion compared the padded seed CV with the small template.
  The mock deliberately pads seed PDFs to their declared sizes. Formatting the
  large byte mismatch exhausted runner memory. Corrected the assertion to compare
  downloaded bytes against the actual authenticated CV response with Buffer.equals.
  No mock change or product failure is claimed. Test child processes were checked;
  no unrelated user browser process was stopped.
- The score labels were visually capitalized by CSS while their text remained
  lowercase. A strict accessible-label test timed out. Updated the actual label
  text to match its visible capitalization. During owned-form review, attached
  the generic server `scores` error to each affected input with aria-describedby
  and aria-invalid, alongside the already supported per-metric field errors.
- The slow-submit assertion initially matched the textarea's own draft text
  before completion. Changed it to wait for the submitted badge, then resumed
  only the unfinished mode/final checks; it passes with the real 2-second delay.
  The final production preview probe initially failed localhost readiness;
  completed it at explicit 127.0.0.1. Both real production routes show Page not
  found, confirming the shared integration blocker. This is not a C10-route PASS.
- Retained input across errors, omitted blanks rather than submitting zero/null,
  and kept submit disabled until uncertain-save reconciliation succeeds. No
  invented comment maximum, score average, assessment edit API or final decision
  mutation is included.

Raw logs explicitly distinguish expected error-mode 500 responses from normal
authorization tests. The regression suite intentionally logs invalid-clock and
unavailable-data exceptions while asserting fail-closed 500 behavior; all 19
tests pass. Historical failed runner attempts are described above; they are not
silently counted as passing acceptance checks.

The unchanged checker's raw transcript/JSON include two previews of binary PDF
bytes in NOTE messages. Their replacement characters/NUL are binary-preview
output, not corruption of authored English/Vietnamese text. These raw artifacts
are preserved; PDF content equality is checked separately by the browser test.

Read request logs: normal 104 requests, slow 3, error 2 (both expected 500),
retry-normal 2, empty 2, isolated clock 16, fresh contract/regression 158, isolated
mode selector/final form 23 (three expected error-mode 500). No unexpected 500 in
normal, clock or contract runs; no uncaught browser page error. Initial resource
counts are asserted explicitly. The 19 completed original scenarios were
retained; only the corrected mode/final checks and production blocker probe
were resumed. Final candidate changes after the original run were required
textarea semantics and generic score-error association, covered by that tail.

## Reproduction

Use an existing Playwright installation (no project dependency was added):

```powershell
$env:PLAYWRIGHT_MODULE='C:/path/to/existing/node_modules/playwright'
node client/test/interview-browser.cjs
```

The runner builds only an ignored candidate, starts/stops its own test services,
and retains labelled evidence under `brief/pa3/evidence/s6`. The real contract
checker and original production mock source remain unchanged.
