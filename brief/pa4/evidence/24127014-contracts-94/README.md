# PA4 #94 contract checkpoint — 24127014

Date: 1 December 2026 (UTC+7). Contract commit: `25c84fdcca73650068535e83f2e68f085291c01c`. Baseline: main `20d83cf`.

## Contract checks

The unchanged lecturer checker ran in strict-values mode. Each resource file had its own fresh normal PA3 mock process; 03 ran first, without running 02. Each returned 32/32 with exit 0. The orchestrator stopped both processes. See `summary.json`, `02-results.json`, `03-results.json`, corresponding output files and mock request logs. Contract HTTP blocks are unchanged relative to main. This establishes independent mock execution, not acceptance of a PA4 database seed or backend.

Commands, with the allocated localhost port substituted:

```sh
PORT=<allocated-port> MOCK_MODE=normal node mock/server.mjs
node tools/contract-check.mjs --base http://localhost:<allocated-port> --strict-values --only 03-interview-setup.md --json <03-results.json>
# Stop the mock, then start a separate fresh process before the next file.
node tools/contract-check.mjs --base http://localhost:<another-port> --strict-values --only 02-campaigns.md --json <02-results.json>
```

These are command descriptions; the environment assignment syntax above is POSIX. On Windows the orchestrator passed PORT and MOCK_MODE through the child-process environment. No package installation or original tool modification was needed.

## Re-reviews

- #90 at ba5ba8e: `node --test scripts/next-steps.test.mjs`, 9/9 pass.
- #127 at 0fe6a22: `node --test scripts/pre-commit.test.mjs`, 3/3 pass, Git Bash available on the child PATH. Disposable synthetic repositories only; no project hook installation.
- #129 at 9138e12: documentation/provenance review, no runtime test necessary for the corrections.

Exact approved heads and GitHub review URLs are in `review-approvals.json`. Test outputs are preserved. Prior failing results were recorded in earlier log entries; this checkpoint does not manufacture a new red gate or backdate CI.

## Remaining dependencies

The schema/helper #115 must make the documented fresh-seed scenario available. Validate 02/03 again against that real backend before backend acceptance. R7 integration waits for #119, client integration for #121, and X1 for Son's corresponding routes. Prep PR #130 still awaits review. No backend issue is closed by this evidence.
