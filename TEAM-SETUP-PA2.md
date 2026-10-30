# PA#2 — Team setup and working agreement (draft)

## Current status

This local folder is not currently a Git repository. Do not create a new Git history blindly: locate and use the existing team repository with its `.git` folder, or agree with the team on an appropriate new repository. The rubric expects a first commit with the rules file followed by a commit per page and a responsive pass. If a team repository already has history, inspect it; do not rewrite history or claim a first commit that did not happen.

This document is a proposal for the team, not proof of group decisions. Review `CLAUDE.md`, the page responsibilities, and the file names together before coding.

## Proposed responsibilities

| Member | Main page (proposal) | Other work | Review |
|---|---|---|---|
| Phạm Nhựt Anh, 24127014 | `index.html` — create session | Gather screen 1 data and PA#1 differences | Review Sơn's page |
| Nguyễn Trường Sơn, 24127233 | `orders.html` — orders | Coordinate common example orders and states | Review Minh's page |
| Nguyễn Tiến Minh, 24127079 | `summary.html` — summary | Coordinate shared CSS, logs and final evidence collection | Review Anh's page |

Everyone runs checks on their own page, documents their own AI use and commits under their own Git identity. Assign a single owner for shared files at a time. Any shared CSS changes should be communicated and reviewed, not edited concurrently.

## Suggested collaboration flow

1. Agree on file names, navigation, CSS choice, breakpoints, spacing scale, consistent sample data and handling of unwired controls. Record real decisions in the Phase 2 group-decision section of `PA2-AI-LOG-phases.md`.
2. Check `git status` and `git log` in the actual team repository; each member configures their own local Git name/email. Use short-lived branches from the same base, each editing their assigned page and personal log. Agree who handles the shared CSS and documentation.
3. Before merging, inspect changes and manually test direct-file navigation with JavaScript off. Integrate changes one branch at a time; resolve conflicts together. Do not fabricate authorship or commit history. Never force-push.
4. Each member appends their exact prompts to their own work record and their AI entries in `team-logs/AI-LOG-<ID>.md`. One coordinator combines actual entries into `brief.md` and the final root `AI-LOG.md` in phase order. The PA#1 log is preserved in `docs/pa1/AI-LOG.md`.
5. Run all three pages at 360/768/1280 px, JS off. Save nine full-page screenshots in `screenshots/`; upload each page to the W3C checker and save results in `checks/`. Check semantic structure, contrast and keyboard use; record who checked what.
6. Fill `PROTOTYPE.md` from the finished pages, then complete `PA2-SELF_ASSESSMENT_REPORT.md` against the seven rubric criteria. The PA#1 report is preserved in `docs/pa1/SELF_ASSESSMENT_REPORT.md`; install the finished PA#2 report as root `SELF_ASSESSMENT_REPORT.md`.
7. Zip the actual repository folder including `.git`, without `node_modules`. Re-open the ZIP and inspect it. Final name: `24127014-24127079-24127233_<team-score>.zip`; replace the placeholder only with the team's actual agreed total. Deadline: 2026-11-09 22:00 local course time.

## Decisions to record at the meeting

- Repository location and existing history; ownership of shared files and integration.
- Page assignments and cross-reviewers; page file names and routes.
- Plain CSS versus one allowed framework, spacing, breakpoints and a consistent sample dataset.
- Differences from PA#1 required by the static, no-JavaScript milestone.
- Testing schedule, evidence owner, log coordinator, final score and submitter.
