# Self-assessment — PA#2

Submitted by:
- 24127014 — Phạm Nhựt Anh
- 24127079 — Nguyễn Tiến Minh
- 24127233 — Nguyễn Trường Sơn

Total I claim: 90 / 100 (equals the number in `24127014-24127079-24127233_90.zip`)

Final check on 2026-11-09 (commit after `ae8c130`): all three pages loaded at 360, 768 and 1280 px with JavaScript disabled (`AI-LOG.md` → P5-24127079-04).

| Criterion | Max | I claim | Evidence |
|---|---:|---:|---|
| 1. Three linked screens that trace back to the brief | 20 | 18 | `index.html` → `review.html` → `schedule.html`, the three ClubFlow screens in `docs/pa1/` in flow order. Every `href` is relative and points to an existing file; the step bar links the three pages; no `#` links. Every *Fix these* item is fixed and listed in `PROTOTYPE.md` section 4, with one table per page. Cross-checks: #6 (`index.html`), #4 (`review.html`), #5 (`schedule.html`). |
| 2. Responsive at 360, 768 and 1280 px | 25 | 23 | JavaScript off, all pages, all three widths: `scrollWidth > clientWidth` prints `false`, the right-edge line prints `[]`, no standalone control under 44 px. Layout changes with width: 1/2/3 columns on `index.html`, the details panel beside the list from 1024 px on `review.html`, cards below 1024 px and a table from 1024 px on `schedule.html`. Nine screenshots: `screenshots/<page>-360/768/1280.png`. |
| 3. Semantic, valid HTML | 20 | 18 | W3C File upload, 0 errors on each page: `checks/validator-index.png`, `checks/validator-review.png`, `checks/validator-schedule.png`. `header`/`nav`/`main`/`footer` on every page, one `h1`, no skipped heading level, actions are `<button type="button">`, page changes are `<a href>`, every input has a visible label, no image without `alt`. |
| 4. Design you can check | 10 | 9 | `css/style.css`: spacing scale `--space-1`…`--space-8` (4–64 px), colour tokens, self-hosted Inter, no framework, no `!important`. Smallest text 16 px; lowest computed text contrast 6.2:1 (`schedule.html`) and 6.37:1 (the other two). One `.btn--primary` per page: Publish Campaign, Shortlist Candidate, Approve & Confirm Schedule. |
| 5. The brief and the rules file | 10 | 9 | `brief.md`: the exact prompts of all three members in order, including the page prompts with the screen, constraints (plain CSS and spacing scale, mobile first and breakpoints, no fixed widths, no dependency or JS framework, semantic rules, relative links) and the done checks (three widths, W3C, Accessibility pane). Rules file `CLAUDE.md` with stack, *Always* and *Never* lists. |
| 6. AI-LOG.md | 10 | 8 | `AI-LOG.md`, merged phase by phase: 58 entries, each with tool, request, Kept, Changed, Rejected, Checks and commit. Entries that record an assistant error and the check that caught it include P4-24127079-03 (the right-edge Console line at 360 px found 5 elements reaching 633 px) and the members' B3 entries. Some early entries say "Rejected: None". |
| 7. Commit history | 5 | 5 | First commit `8563eed` adds `CLAUDE.md`. One page per commit: `feat(index)` `657a9bd`, `feat(review)` `4faea99`, `feat(schedule)` `1f31717`; responsive pass per page: `3216e7c`, `7295113`, `dd34fb7`. Every member commits under their own name (Sơn's commits use his GitHub no-reply email). |
| **Total** | **100** | **90** | |

## What we did not manage

- Controls that would change data (Publish Campaign, Shortlist, Reject, filters, Resolve, Approve & Confirm Schedule, etc.) are static buttons; they are listed in `PROTOTYPE.md` → *Not wired yet*.
- The team did not use React, which the lecturer allowed on 2026-11-07; it kept the static pages it had already built (`README.md` section 13).
- The W3C results come from each member's manual File upload. The coordinator's automated run could not reach validator.w3.org (HTTP 403), so it did not repeat the W3C check.
- Several early log entries record no rejected output; the assistant errors are concentrated in the Phase 4 entries.

## What we would do differently

- Write each page's *Changed since the brief* rows while building the page. Comparing the pages with `docs/pa1/` only at hand-in found visible differences on `index.html` and `review.html` that were not yet listed (`cd4ded1`).
- Keep the project board current. `review.html` was finished on 2026-11-07, but its cards stayed in Todo until the coordinator's final check on 2026-11-09.
- Run the W3C check and a contrast check during each cross-check, not only rely on the page owner's capture.
- Put the updated rubric file in the repository as soon as it is announced, so every member works from the same text instead of a summary.
