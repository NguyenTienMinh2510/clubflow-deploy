# R1 written-first checkpoint — 24127014

Date: 2 December 2026. First test commit: f6a2da87d09514f6d632e82184c082ae05768754, before any campaign implementation. Formatting-only follow-up: b76027e. The branch includes reviewed M-1 #133 and M-2 #134 as explicit unmerged dependencies, plus Anh's contract/HARNESS records, preserving their authors and history.

The three R1 tests send actual HTTP requests through startTestServer/createApp. Each creates its own saved working draft after a fresh seed, captures Executive/public state, sends the invalid publish, reads both states again, and sends a valid publish control before evaluating assertions. The assertions require indexed field errors, unchanged saved/public state and a successful valid publication. Missing-title uses the API field name. The invalid dates case places closesAt before opensAt; the quota case omits positions[0].quota. No mock response, alternate app, schema edit or bypass endpoint is used.

The initial run at f6a2da8 executes all three tests: 0 pass / 3 fail, HTTP 404 instead of 400 because the foundation mounts no resource routers. This is a real red HTTP baseline, not an isolated validation-bug reproduction or implemented R1 proof. The valid publish controls are also sent to that missing endpoint; a future blanket-400 implementation will fail those controls.

After bringing in M-2 and formatting the new test, npm run format:check and npm run lint pass. npm test runs 9 tests: the original 6 foundation tests pass and the 3 new R1 tests fail as expected. See raw outputs, summary.json and current-checks.json. A preliminary attempt started before npm ci completed and failed at module import; that output was discarded and is not the written-first evidence.

Use a dedicated empty test database: the shared seed resets it. The local evidence used a separate PostgreSQL 17.7 instance bound to loopback. Connection strings/secrets are not included. Reproduce with the server/.env.example settings adapted to your test database, then npm ci --ignore-scripts and npm test.

Do not merge the red test head alone. #96 must implement the actual routes after this test commit and preserve every assertion. Review these tests now; the later implementation PR must carry this history and pass the complete suite before merging. This checkpoint does not close #96/#97, claim backend contract acceptance or represent student-authored manual work.
