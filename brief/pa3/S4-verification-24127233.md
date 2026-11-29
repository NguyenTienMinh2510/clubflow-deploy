# S4 C5/C6 verification — 26 November 2026

> 27 November update: Minh registered the actual routes; #79 was approved at 3458121 and merged as 64df289. #37 is closed. The candidate/blocker account below is historical. Current production evidence is in evidence/completion-s4 and AI-LOG entry 26.


Owned implementation: initial `049e107`, followed by the availability-focus fix in this PR. Branch: `apply/37-application-submission`, Draft PR #79. Base: integrated main `b7ae780`.

**Owned implementation: complete. Candidate acceptance: PASS. Production registration/acceptance: BLOCKED (Minh).** No production integration or full C1–C11/X1 completion is claimed.

## Environment and scope

Node 24.12.0, locked client dependencies (`npm ci`), Vite production build, temporary Playwright with installed Microsoft Edge. No project dependency/config change. The optional design/webapp-testing skills named in CLAUDE are unavailable.

The temporary client copy bundles the exact owned S4 pages with only a routing adapter and exact C1 `c50a698` source. Shared production files stay unchanged. Browser tests call the actual integrated mock, not mocked application/schedule/result data. Normal/slow/error/empty servers start independently. The first/second-position test uses an explicitly labeled temporary copy of the unchanged server modules with only Student A's existing applications removed; production seeds remain unchanged.

## Results

| Acceptance | Result | Actual evidence / limit |
|---|---|---|
| C5 context/profile | PASS, candidate | Published campaign/position, read-only name/student ID/faculty; one campaign GET and one `/auth/me` GET per load |
| Required fields and live errors | PASS | Invalid required fields produce no POST; labels, inline messages and ARIA field association retained |
| PDF | PASS | Wrong filename/type, >5 MB and false `%PDF-` prefix blocked before POST; protected download equals uploaded bytes |
| Exact limits | PASS | 300 words accepted, 301 rejected; exactly 5,242,880 bytes accepted by actual POST 201; one byte above blocked |
| Availability | PASS | Two choices rejected; third clears error; unit tests reject duplicate/unknown IDs; no interview reservation implied |
| Multipart/contact editing | PASS | Real POST 201 persists application-specific email/phone; profile identity is not sent as an override |
| Concurrent submit / success | PASS | Two immediate `requestSubmit()` calls send one POST; API result supplies new ID and the detail link |
| Multiple positions | PASS, explicit fixture | First Content and second Communications submissions return distinct A13/A14, two own list records; no production seed edit |
| Duplicate | PASS | Actual 409 resolves via own GET to A01 and its detail link; failed lookup Retry does not resend POST |
| Closed intake | PASS | Executive closes intake after the form loads; actual POST 409 preserves statement/three choices/File; direct closed route explains and disables submission |
| Upload/error mapping/retry | PASS, injected first response | Injected 400 email field and 500 upload/lookup/CV transport errors test client mapping/retention; retries use real APIs. These injections are not backend validation evidence |
| C6 own list/detail | PASS, candidate | Three separate own records; direct detail/reload; actual foreign 403 and missing 404 display recovery without private identity |
| Screening privacy | PASS | Explicit public rejection reason appears; Executive-only sentinel internal note does not appear |
| Confirmed visibility | PASS | Before confirmation no assignment displayed; after confirmation the API-projected room/time appears |
| Published result visibility | PASS | No final result before publication; afterward A01 Pass/A02 Fail remain distinct in list and detail |
| Four modes | PASS, candidate | Real slow >=1.8 s with loading; error 500 and Retry; nested empty collection/position state; normal flows above |
| Request counts | PASS | C5 one GET per campaign/profile, C6 one collection/detail GET per load, one CV GET per download; Retry reloads only failed resource |
| Responsive | PASS, candidate | C5/list/detail at 360/768/1280; no document overflow. Wide C6 table scrolls inside its own focusable region |
| Keyboard | PASS | Email → Phone tab order, Space on labeled availability; corrected invalid-window focus to the first checkbox |
| Auth/C1 | PASS, candidate | Actual C1 Apply → actual Sign in → C5 preserves both query IDs; Executive/Interviewer blocked before C5/C6 resource reads |
| Actual production routing/navigation | BLOCKED | App.jsx/FRONTEND.md belong to Minh and remain unchanged; no permission was supplied |
| X1/full C1–C11 | NOT RUN | Separate post-merge cross-check, outside this S4 scope |

Machine-readable evidence: `evidence/s4/checks.json` records **32 successful browser checks** across the completed groups, the initial helper interruption and its resolution. This is not a claim that the first monolithic runner exited successfully. Four representative screenshots in that directory are explicitly candidate captures; the later focus-only source fix does not alter their layout.

## Automated / contract checks

`node --test client/test/application-form.test.mjs`: **3/3 PASS**. Tests cover accepted exact boundaries, required/contact validation, duplicate/unknown windows and disguised PDF content. `File` is imported from `node:buffer` for Node 18 compatibility.

Client lint: **PASS**, three existing warnings confined to shared `auth.jsx` and `useApi.js`; no new owned-source warning. Temporary combined production build: **PASS**, 471 modules bundled. Shared production build acceptance remains blocked by registration, so an unregistered baseline build is not used as evidence that S4 is integrated.

On one fresh actual mock with unchanged seed, the unchanged lecturer checker runs **01 → 07 once each**, using `--only <file>` in continuous order so browser lifecycle assertions can run between files. Results: **146/146**, exit 0 for each file:

| File | PASS |
|---|---|
| 01 | 5/5 |
| 02 | 32/32 |
| 03 | 32/32 |
| 04 | 30/30 |
| 05 | 15/15 |
| 06 | 20/20 |
| 07 | 12/12 |

The same server records 168 requests including repeated checker sign-ins and the lifecycle UI reads, with no 500. This phased run is not represented as the previous single-process 150-request S3 run. Actual error mode has eight expected 500 replies for four initial reads plus Retry reads; other recorded normal/slow/empty acceptance servers have no 500. Request logs were read before cleanup. Contracts/mock/tools remain unchanged.

## Finding and correction

The first implementation queried `[aria-invalid="true"]` when focusing a rejected submit. For availability, that selects the non-focusable fieldset before its checkbox, leaving keyboard focus at Submit. Changed the owned form to target invalid input/textarea controls. The browser regression waits for the rendered animation frame and then verifies the first invalid checkbox is focused. An immediate synchronous assertion initially raced that frame; corrected the probe rather than weakening the UI requirement.

The initial browser runner also used `Email` for the existing shared sign-in field, whose actual label is `E-mail`. It stopped after 15 completed checks. Corrected only the helper and ran the remaining four tail checks, retaining earlier successful evidence. No shared SignIn change or product defect is fabricated from this helper error.

## Remaining handoff

Minh must apply `S4-routing-handoff-24127233.md` and run actual registered-route acceptance. The requester explicitly confirmed no shared-file authorization and requested a precise handoff instead. Keep #79 Draft; #37 remains open. S5 is independently ready after S3 but is not implemented in this PR. PR #78's separate Prompt/entry 22 is preserved; this branch records Prompt/entry 23 without duplicating 22.
