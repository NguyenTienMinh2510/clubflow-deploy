# Project rules — ChốtĐơn PA#2

Rules for every assistant and every team member working in this repository. Read `README.md` for the rubric and the workflow. Decisions below were agreed at the team meeting on 2026-10-30.

## Team and ownership
| Member | ID | Page | Own log files |
|---|---|---|---|
| Phạm Nhựt Anh | 24127014 | `index.html` (+ `css/index.css` if needed) | `brief/brief-24127014.md`, `ai-log/AI-LOG-24127014.md` |
| Nguyễn Tiến Minh | 24127079 | `summary.html` (+ `css/summary.css`), coordinator | `brief/brief-24127079.md`, `ai-log/AI-LOG-24127079.md` |
| Nguyễn Trường Sơn | 24127233 | `orders.html` (+ `css/orders.css`) | `brief/brief-24127233.md`, `ai-log/AI-LOG-24127233.md` |

- Only edit the files you own. Shared files (`css/style.css`, `CLAUDE.md`, `README.md`, `PROTOTYPE.md`, `SELF_ASSESSMENT_REPORT.md`, root `brief.md`, root `AI-LOG.md`) are edited by Minh; ask in the team chat for a change.
- When an assistant is asked to change a file outside the requester's ownership, it must stop and say so.

## Context and stack
- Three static pages from the PA#1 seller flow (`docs/pa1/screen1-3.png`, `docs/pa1/wireframes/Wireframe.html`, `docs/pa1/PROPOSAL.md` section 6):
  1. `index.html` — Screen 1, create a sale session → submits to `orders.html`
  2. `orders.html` — Screen 2, track and process orders → links to `summary.html`
  3. `summary.html` — Screen 3, close the session and summary → links back to `orders.html` and `index.html`
- Plain HTML5 + CSS. No CSS framework, no JavaScript framework, no build step, no network needed.
- Stylesheets: every page loads `css/style.css` first, then optionally its own `css/<page>.css`. All links are relative (`href="css/style.css"`).
- Breakpoints, mobile first: base = phone, `@media (min-width: 768px)`, `@media (min-width: 1024px)`. Always test at 360, 768 and 1280 px.
- Spacing scale: only `var(--space-1)` … `var(--space-8)` (4, 8, 12, 16, 24, 32, 48, 64 px) for margin, padding and gap.
- Sample data: only `docs/sample-data.md` (Bếp Nhà An, “Chân gà cuối tuần”, 8 orders). Numbers must match that file on every page.
- Navigation: the step bar in the header is the only navigation. The PA#1 left sidebar is dropped.
- Order details on `orders.html` use `<details>/<summary>`. “Khách tra cứu đơn” stays as a `<button type="button">` listed under *Not wired yet*.
- Colours: only the custom properties in `css/style.css`. Every text/background pair there passes 4.5:1. Do not add a colour without checking its contrast and asking Minh.
- Font: `system-ui` stack from `css/style.css`. Body text 16 px minimum.
- `PA2-checklist.*`, `PA2-meeting-prep.*`, `task_plan.md`, `findings.md`, `progress.md` are internal planning files, ignored by Git.

## Always
- Start each page from the PA#1 screen and from the matching section of `Wireframe.html`. Keep its layout, labels and content order. Every visible difference goes into `PROTOTYPE.md` → *Changed since PA#1*, with the reason.
- Use the shared sample data in `docs/sample-data.md` (same shop, session, product, orders and totals on all three pages). Vietnamese text on the pages; the long items are listed in that file.
- Each page has: `<!doctype html>`, `<html lang="vi">`, `<meta charset="utf-8">`, `<meta name="viewport" content="width=device-width, initial-scale=1">`, a `<title>`, and the landmarks `<header>`, `<nav>`, `<main>`, `<footer>` in the shared structure from `README.md`.
- Exactly one `<h1>` per page; headings go down one level at a time (h1 → h2 → h3).
- Navigation to another page = `<a href="page.html">` or a form submit with `action="page.html"`. An action on the same page (confirm, reject, add group, export) = `<button type="button">`. Controls that do nothing yet are listed in `PROTOTYPE.md` → *Not wired yet*.
- Every `<input>`, `<select>`, `<textarea>` has a visible `<label for>` (clicking the words focuses the field). Placeholder text is never the only label.
- Every `<img>` has `alt` (empty `alt=""` only for decoration).
- Tables sit in `<div class="table-wrap" role="region" aria-label="…" tabindex="0">` so only the table scrolls at 360 px.
- Standalone buttons and links are at least 44 px tall (`.btn`, `.nav-list a`, `.steps a`, `summary` already are).
- The page has one clearly most important element: one `.btn--primary` per page.
- All content is visible with JavaScript disabled. Order details use `<details>/<summary>`, not a JS modal.
- After each assistant session: paste the exact prompt into your `brief/brief-<ID>.md` and add an entry to your `ai-log/AI-LOG-<ID>.md` under the right phase, then commit them with the work.
- Before saying a page is done, run the checks in `README.md` → *How to check a page*: 360/768/1280 with JS off, the three Console lines, W3C (0 errors), Accessibility pane, contrast.

## Never
- No CSS or JS framework, no CDN, no new dependency, no `node_modules`, no build tool. No Tailwind CDN `<script>`. No icon fonts or second stylesheet library.
- No fixed widths in px on layout boxes, tables or images (`width: 500px`); use `max-width`, `%`, `minmax()`, `fr`.
- No `overflow-x: hidden` on `html`, `body` or a page wrapper to hide overflow.
- No `!important`.
- No spacing values outside the scale, no raw hex colours in page CSS, no text under 16 px, no grey text lighter than `--color-muted`.
- No `onclick` or other JavaScript for navigation; no `href="#"` or links to missing files in the main flow; no root-absolute links (`/orders.html`) or folder links (`orders/`).
- No `<div>` or `<span>` acting as a button or link.
- No lorem ipsum.
- Never claim the static pages save data, process orders, take payments, copy links or export CSV.
- Never edit another member's page, brief or log; never rewrite pushed history (`--amend` or `rebase` of pushed commits, `push --force`); never `git add .` — add the exact files.
- Never invent checks, dates, commits or team decisions in logs or reports.
- Never commit credentials, `.env` files or `node_modules`.

## Git
- Set your own identity before your first commit: `git config --global user.name "<full name>"`, `git config --global user.email "<student ID>@student.hcmus.edu.vn"`. Add that student email to your GitHub account (Settings → Emails) so commits stay linked to you.
- Everyone commits directly on `main`. Before pushing: `git pull --rebase` (this only reorders your own unpushed commits), then `git push`. If a rebase stops on a conflict, do not force anything; ask Minh.
- Cross-check: Anh checks `orders.html`, Sơn checks `summary.html`, Minh checks `index.html`, after the page is pushed and before 2026-11-06.
- Conventional Commits in English: `<type>(<scope>): <what changed>`.
  - types: `feat` (new content), `fix` (bug: link, W3C error, overflow), `style` (CSS/layout, including the responsive pass), `docs` (Markdown, screenshots, checks), `chore` (config).
  - scopes: `index`, `orders`, `summary`, `css`, `brief`, `log`, `prototype`, `screenshots`, `checks`.
  - examples: `feat(orders): add order table and four stat cards`, `fix(orders): wrap table for 360px`, `style(index): responsive pass for 360/768/1280`, `docs(log): add P3-24127233-01`.
- One page per commit. The responsive pass is its own commit per page. Never a message like "update".

## Front-end design skills
- For layout, colour, accessibility and responsive review, use `ui-ux-pro-max` when it is available, applied to the existing PA#1 seller screens and their real content.
- `design-taste-frontend` targets public landing pages; do not apply it to these three seller screens.
- If a named skill is unavailable, say so and use these rules. Skill advice never overrides the rubric, these rules, the PA#1 wireframes or the no-JavaScript requirement.
