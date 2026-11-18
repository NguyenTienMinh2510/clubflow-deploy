# Project rules — ClubFlow PA#2

Rules for every assistant and every team member working in this repository. Read `README.md` for the rubric and the workflow. The team agreed the workflow rules at the meeting on 2026-10-30. On 2026-11-05 the topic changed from ChốtĐơn to ClubFlow (lecturer's final project brief). There was no time for another meeting, so Minh (coordinator) set the ClubFlow decisions that day, following the brief and the rubric wherever they decide something; they are listed in `README.md` section 13. On 2026-11-07 the lecturer announced that each team decides its own layout, content and colours (a difference from the brief's screens no longer costs marks) and may build with React. The team keeps its static HTML/CSS pages and the design already in place; the rules below about the Stitch screens and the stack are now team decisions, not rubric requirements. Tasks and deadlines are GitHub issues in the project "ClubFlow · PA#2 Responsive Prototype" (https://github.com/users/NguyenTienMinh2510/projects/5).

## Team and ownership
| Member | ID | Page | Own log files |
|---|---|---|---|
| Phạm Nhựt Anh | 24127014 | `index.html` — Screen 1 (+ `css/index.css` if needed) | `brief/brief-24127014.md`, `ai-log/AI-LOG-24127014.md` |
| Nguyễn Trường Sơn | 24127233 | `review.html` — Screen 2 (+ `css/review.css`) | `brief/brief-24127233.md`, `ai-log/AI-LOG-24127233.md` |
| Nguyễn Tiến Minh | 24127079 | `schedule.html` — Screen 3 (+ `css/schedule.css`), coordinator | `brief/brief-24127079.md`, `ai-log/AI-LOG-24127079.md` |

- Only edit the files you own. Shared files (`css/style.css`, `CLAUDE.md`, `README.md`, `PROTOTYPE.md`, `SELF_ASSESSMENT_REPORT.md`, `docs/sample-data.md`, root `brief.md`, root `AI-LOG.md`) are edited by Minh; ask in the team chat for a change.
- When an assistant is asked to change a file outside the requester's ownership, it must stop and say so.

## Context and stack
- Product: **ClubFlow**, the class final project. Source: `docs/clubflow/ClubFlow-final-project-brief.pdf`. Start screens: `docs/pa1/screen1-3.png` (the brief's Google Stitch screens, kept unchanged as the rubric asks). They are a design to improve, not a picture to copy.
- The prototype shows one **Executive** (club recruitment lead) running one campaign. Three pages in this order:
  1. `index.html` — Create Recruitment Campaign. **Publish Campaign** is the primary action. An **Applications** link opens `review.html`.
  2. `review.html` — Application Review. **Continue to Interview Scheduling** links to `schedule.html`.
  3. `schedule.html` — Interview Scheduling. Links back to `review.html` and `index.html`. **Approve & Confirm Schedule** is the primary action, shown as blocked (sample data section 6).
- Plain HTML5 + CSS, no build step, no network needed. The assignment allows a CSS framework loaded as a CSS file, or React (with a built `dist/`); this team uses only `css/style.css` and no React. Data is written into the HTML. Pages are marked with JavaScript turned off.
- Stylesheets: every page loads `css/style.css` first, then optionally its own `css/<page>.css`. All links are relative (`href="css/style.css"`).
- Breakpoints, mobile first: base = phone, `@media (min-width: 768px)`, `@media (min-width: 1024px)`. Always test at 360, 768 and 1280 px, with no sideways page scroll.
- Spacing scale: only `var(--space-1)` … `var(--space-8)` (4, 8, 12, 16, 24, 32, 48, 64 px) for margin, padding and gap.
- Sample data: only `docs/sample-data.md` (SAB Recruitment 2026, 3 positions, 12 applications, 3 interviewers, 3 rooms, interview day Nov 7, 2026). Dates, names and counts must match that file on every page.
- Interface text stays in English, as in the brief and the Stitch screens (button names, status labels, headings). People's names are Vietnamese. Use `<html lang="en">`.
- Navigation: the step bar in the header is the only navigation (Campaign → Applications → Scheduling). The Stitch left sidebar is dropped, because its links (Dashboard, Help & Support…) lead to pages that are not built.
- Application details on `review.html` use `<details>/<summary>` per row, or a details panel placed beside the list at 1024 px and below it at smaller widths. The details never cover the list. Both stay readable at every width with JavaScript off.
- Scope questions go to the product owners, in the post "ClubFlow — questions for the product owners" in the course Facebook group, starting with `#WAD24KTPM1`. When a page relies on an answer, cite it in `PROTOTYPE.md`.
- Colours: only the custom properties in `css/style.css`. Every text/background pair there passes 4.5:1. Do not add a colour without checking its contrast and asking Minh.
- Font: Inter, self-hosted in `fonts/` (SIL OFL, `fonts/OFL.txt`) and declared in `css/style.css`; `system-ui` is the fallback. Never load a font from Google Fonts or another CDN. Body text 16 px minimum.
- Visual style: modern minimalism. White cards with a soft border and shadow on a light grey page; blue only for the one primary button, links and the current step; secondary buttons are neutral; status colour only where it carries meaning (badges, stat values, the conflict card).
- `PA2-checklist.*`, `PA2-meeting-prep.*`, `task_plan.md`, `findings.md`, `progress.md` are internal planning files, ignored by Git.

## Fix these (from the brief, must hold on every page)
- One timeline on all three pages: applications open Sep 15, 2026, close Oct 30, 2026, interviews on Nov 7, 2026.
- `review.html` title and top bar say "Application Review", never "Create Recruitment Campaign · DRAFT MODE".
- On `review.html` the application details never cover the list (see Context).
- On `schedule.html` the counts add up to the table rows: 5 Proposed + 2 Conflict + 1 Unassigned = 8 rows.
- The conflict is a real overlap: A01 and A02 (same applicant, 09:20–09:40). The banner names both interviews.
- Applicants, interviewers and the Executive are different people.
- No "Verified" wording anywhere (university account verification is under *Not Building*).
- Footer text: `ClubFlow · Static prototype for PA#2 · sample data only.` No "©", Privacy Policy, Terms of Service or Support Center.

## Always
- Start each page from its Stitch screen. Keep its sections, labels and content order, except where *Fix these* or these rules say otherwise. Every visible difference goes into `PROTOTYPE.md` → *Changed since the brief*, with the reason.
- Use the shared sample data in `docs/sample-data.md`. The long items are listed in that file.
- Each page has: `<!doctype html>`, `<html lang="en">`, `<meta charset="utf-8">`, `<meta name="viewport" content="width=device-width, initial-scale=1">`, a `<title>`, and the landmarks `<header>`, `<nav>`, `<main>`, `<footer>` in the shared structure from `README.md`.
- Exactly one `<h1>` per page; headings go down one level at a time (h1 → h2 → h3).
- Navigation to another page = `<a href="page.html">` or a form submit with `action="page.html"`. An action on the same page (Save as Draft, Preview, Shortlist, Reject, Edit, Resolve, + Assign Slot, Export, Approve) = `<button type="button">`. Controls that do nothing yet are listed in `PROTOTYPE.md` → *Not wired yet*.
- Every `<input>`, `<select>`, `<textarea>` has a visible `<label for>` (clicking the words focuses the field). Placeholder text is never the only label.
- Every `<img>` has `alt` (empty `alt=""` only for decoration).
- Tables sit in `<div class="table-wrap" role="region" aria-label="…" tabindex="0">` so only the table scrolls at 360 px.
- Standalone buttons and links are at least 44 px tall (`.btn`, `.nav-list a`, `.steps a`, `summary` already are).
- The page has one clearly most important element: one `.btn--primary` per page.
- Status is never shown by colour alone: every badge has its word (Proposed, Conflict, Unassigned, Shortlisted, Rejected, Pending Review).
- All content is visible with JavaScript disabled.
- After each assistant session: paste the exact prompt into your `brief/brief-<ID>.md` and add an entry to your `ai-log/AI-LOG-<ID>.md` under the right phase, then commit them with the work.
- Before saying a page is done, run the checks in `README.md` → *How to check a page*: 360/768/1280 with JS off, the three Console lines, W3C (0 errors), Accessibility pane, contrast.

## Never
- No JS framework, no CDN, no new dependency, no `node_modules`, no build tool. No Tailwind CDN `<script>`. No icon fonts or second stylesheet library.
- No fixed widths in px on layout boxes, tables or images (`width: 500px`); use `max-width`, `%`, `minmax()`, `fr`.
- No `overflow-x: hidden` on `html`, `body` or a page wrapper to hide overflow.
- No `!important`.
- No spacing values outside the scale, no raw hex colours in page CSS, no text under 16 px, no grey text lighter than `--color-muted`.
- No `onclick` or other JavaScript for navigation; no `href="#"` or links to missing files in the main flow; no root-absolute links (`/review.html`) or folder links (`review/`).
- No `<div>` or `<span>` acting as a button or link. No fixed or absolute overlay drawer.
- No lorem ipsum.
- Never edit `docs/pa1/` (the brief's three screens, kept unchanged for the comparison) or `docs/chotdon-pa1/` (archive of the old ChốtĐơn topic, not used for PA#2).
- Never claim the static pages save drafts, publish campaigns, change application status, generate or confirm schedules, export files or send notifications.
- Never show anything from *Not Building* in the brief: multiple clubs, account registration, university verification, SSO, AI ranking, analytics dashboards, chat.
- Never edit another member's page, brief or log; never rewrite pushed history (`--amend` or `rebase` of pushed commits, `push --force`); never `git add .` — add the exact files.
- Never invent checks, dates, commits, team decisions or product-owner answers in logs or reports.
- Never commit credentials, `.env` files or `node_modules`.

## Git
- Set your own identity before your first commit: `git config --global user.name "<full name>"`, `git config --global user.email "<student ID>@student.hcmus.edu.vn"`. Add that student email to your GitHub account (Settings → Emails) so commits stay linked to you.
- Everyone commits directly on `main`. Before pushing: `git pull --rebase` (this only reorders your own unpushed commits), then `git push`. If a rebase stops on a conflict, do not force anything; ask Minh.
- Cross-check: Anh checks `review.html`, Sơn checks `schedule.html`, Minh checks `index.html`, after the page is pushed and before the submission deadline.
- Conventional Commits in English: `<type>(<scope>): <what changed>`.
  - types: `feat` (new content), `fix` (bug: link, W3C error, overflow), `style` (CSS/layout, including the responsive pass), `docs` (Markdown, screenshots, checks), `chore` (config).
  - scopes: `index`, `review`, `schedule`, `css`, `data`, `brief`, `log`, `prototype`, `screenshots`, `checks`.
  - examples: `feat(review): add application table and stat cards`, `fix(schedule): wrap table for 360px`, `style(index): responsive pass for 360/768/1280`, `docs(log): add P3-24127233-01`.
- One page per commit. The responsive pass is its own commit per page. Never a message like "update".

## Front-end design skills
- For layout, colour, accessibility and responsive review, use `ui-ux-pro-max` when it is available, applied to the three ClubFlow Executive screens and their real content.
- `design-taste-frontend` targets public landing pages; do not apply it to these three screens.
- If a named skill is unavailable, say so and use these rules. Skill advice never overrides the rubric, the brief, these rules or the no-JavaScript requirement.

## PA#3 — design and motion in `client/`

The PA#2 pages at the repository root stay static (no JavaScript). The rules below apply only to the React app in `client/` (PA#3).

- Design skills, when available on your machine:
  - `ui-ux-pro-max` for layout, colour, typography, accessibility and responsive review of every screen.
  - `frontend-design` for the visual direction of a screen (spacing, hierarchy, details), applied to the real ClubFlow content.
  - `design-taste-frontend` only for the public campaign page (C1), which visitors see before signing in; not for the signed-in app screens.
  - `dataviz` before any chart, stat tile or counter (statistics in C7, schedule counts in C8).
  - `webapp-testing` or the Playwright MCP to check the result in a browser at 360, 768 and 1280 px.
- Animation library: Motion (`motion` package, `import { motion } from "motion/react"`), installed with npm and bundled into `client/dist/`. No CDN. It is listed in `FRONTEND.md` → *Libraries* with its reason. No second animation library.
- Use motion only where it explains a change: the CV drawer opening beside the list (C7), moving between screens, loading skeletons, a row changing status (Shortlisted, Rejected, Proposed, Conflict, Unassigned), the result notification (C11), and an optional entrance on the public campaign page (C1).
- Keep it short: 150–300 ms, ease-out, opacity and transform only. No looping or decorative animation on main-flow screens.
- Respect `prefers-reduced-motion`: wrap the app in `<MotionConfig reducedMotion="user">`, so animation turns off for users who ask for it.
- Motion must never: hide data while it waits (content is in the DOM and readable as soon as the API answers), cause horizontal scroll at 360 px, cover the list with the drawer, shrink a tap target under 44 px, or delay a button so a click is lost.
- Any other new dependency (UI kit, icon set, form library) is asked in the team chat first and approved by Minh, then listed in `FRONTEND.md` → *Libraries*.
