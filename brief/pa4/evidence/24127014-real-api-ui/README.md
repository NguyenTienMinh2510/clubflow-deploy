# C1/C3/C4 on the real API — partial #100 verification

Date: 3 December 2026. Actor: Codex/Playwright, not a manual student walkthrough. Application source: 43b43b0; the subsequent main merge d343a72 changes only documentation, not client/server source. The existing Vite production build was served through `vite preview` with `/api` proxied to the real Express server. No mocked response, route adapter, API source change or new dependency was used.

## Results

`results.json` and `console.txt` record 11 successful checks, no page errors and no external asset requests. Full-page screenshots cover C1, C3 and C4 at 360, 768 and 1280 CSS pixels, plus the indexed C4 400 case at 1280. Every page has one h1, labelled form controls and document scroll width no greater than its viewport. Representative screenshots were visually inspected.

- C1 opens directly and displays the campaign returned by the public API.
- C3 opens a protected URL, signs in using the real API and returns to that URL. Saving a draft leaves public content unchanged; a page reload restores the saved draft. Publish updates the public campaign.
- C4 saves an explicit empty room selection through PUT, receives roomIds:[], then retains the empty selection after a page reload. The room catalogue still has three entries.
- To exercise a real server-side field error without a stub, another authenticated actor adds an unused position, the UI loads it, then that actor removes it. Saving the stale UI selection returns indexed assignments[0].positionIds validation errors. The message appears beside the appropriate group, aria-invalid/aria-describedby are linked correctly and the user's checkbox selection remains checked.

## Reproduction and isolation

Build `client/`, then run `node brief/pa4/evidence/24127014-real-api-ui/browser.mjs` from the repository root. Provide DATABASE_URL for a disposable dedicated database, JWT_SECRET, APP_TODAY=2026-10-20T10:00:00+07:00, and a separate UPLOAD_DIR. Set PLAYWRIGHT_MODULE to an installed Playwright module if it is not locally resolvable; CHROME_BIN optionally selects Chromium/Chrome. The script seeds only the supplied test database before each viewport. Do not point it at personal or shared development data.

The actual run used a new loopback-only PostgreSQL 17.7 cluster and its dedicated ui100 database. Tokens are obtained through real sign-in and are never saved in the JSON artifacts. External browser requests are aborted. The initial run completed its assertions but hung while closing preview; only the test runner's cleanup was corrected, then the full script reran and exited successfully. The retained results/screenshots are from that final clean run. A later formatter pass changes whitespace only; node --check validates the committed runner.

## Acceptance still pending

This is independent positive-path and indexed-400 evidence, not completion of #100. Shared #121 still owns expired-token clearing, redirection and sign-in messaging. Server restart without seed and JWT-secret rotation must be checked on the integrated final main/dist after that shared work. #145 is approved but has not yet been merged by its author; strict 02/03 acceptance must be rerun after synchronization. Earlier four-mode mock checks are historical evidence, not rerun or relabelled here. No student human gate, X1 cross-check or whole-backend acceptance is claimed.
