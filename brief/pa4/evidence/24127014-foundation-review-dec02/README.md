# PA4 foundation review — 2 December 2026

Reviewer: Pham Nhut Anh (24127014), assisted by Codex desktop. Exact heads and GitHub approvals: review-approvals.json. #133 foundation at 769aa2a; #134 formatter/CI at cc5470c; #132 minutes at 8b2116f.

Original npm scripts were run in detached worktrees after npm ci --ignore-scripts. The database was a newly initialized PostgreSQL 17.7 instance bound to 127.0.0.1, not a pre-existing project database. Both original server suites pass 6/6, with lint passing. The gates revision also passes server format:check and client format:check/lint/build. The three shared client lint warnings and Vite bundle warning remain visible in raw output. This review does not certify unimplemented resource endpoints.

formatter-equivalence.json compares all 40 changed source/test files to the M-1 originals formatted with the M-2 configuration: every comparison is true. Earlier interrupted/Docker attempts are described in log entry P4-24127014-04; only completed outputs are included here. No real secret or database connection URL is saved in this evidence.
