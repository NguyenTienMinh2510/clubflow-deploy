# Project rules — ClubFlow

Rules for every assistant and every team member working in this repository. The current milestone is **PA#3 — Front end in React** (due 2026-11-30, 22:00). Its rubric is the brief: `docs/pa3/PA3-rubric-react-front-end.pdf`. Product source: `docs/clubflow/ClubFlow-final-project-brief.pdf` (the copy attached to PA#3). Tasks and deadlines are GitHub issues in the project board of https://github.com/NguyenTienMinh2510/clubflow; the team plan, timeline and task list are in `docs/pa3/PA3-meeting-prep.md`.

PA#2 (static HTML/CSS) is finished and handed in. Its pages (`index.html`, `review.html`, `schedule.html`, `css/`, `fonts/`), `PROTOTYPE.md`, `docs/pa1/` and `docs/sample-data.md` stay at the repository root as they were submitted. Do not edit them.

## Team and ownership

| Member | ID | Own log files |
|---|---|---|
| Phạm Nhựt Anh | 24127014 | `brief/pa3/brief-24127014.md`, `ai-log/pa3/AI-LOG-24127014.md` |
| Nguyễn Trường Sơn | 24127233 | `brief/pa3/brief-24127233.md`, `ai-log/pa3/AI-LOG-24127233.md` |
| Nguyễn Tiến Minh | 24127079 | `brief/pa3/brief-24127079.md`, `ai-log/pa3/AI-LOG-24127079.md`, coordinator |

- Each member owns the steps (C1–C11), the contract files in `docs/api/`, the mock routes and the screens assigned to them in their GitHub issue. Only edit what you own.
- Shared files are edited by Minh: `CLAUDE.md`, `AGENTS.md`, `FRONTEND.md`, `docs/api/README.md`, `mock/server.mjs` (the shared part: modes, auth, routing), `client/src/` shared code (router, auth context, API helper, layout, styles), `client/package.json`, `client/vite.config.js`, root `brief.md`, `AI-LOG.md`, `SELF_ASSESSMENT_REPORT.md`. Ask in the team chat for a change.
- When an assistant is asked to change a file outside the requester's ownership, it must stop and say so.

## Stack

- `client/`: React app made with Vite. React Router (`BrowserRouter`). Plain CSS (`client/src/styles/`), reusing the PA#2 colour tokens, spacing scale and the self-hosted Inter font; bundled into the build. Motion for animation (see *Design and motion*). No other JavaScript framework (no Next.js, no Remix framework mode), no CSS framework, no UI kit.
- `mock/server.mjs`: Node built-in modules only (`node:http`, `node:fs`, `node:path`, `node:url`), no `npm install`. Starts on `PORT` (default 3001), mode from `MOCK_MODE` (`normal`, `slow`, `error`, `empty`), data from `mock/data/`, every change kept in memory, one log line per request (method, path, status).
- `docs/api/`: the contract. `README.md` (base path `/api`, `Authorization: Bearer <token>`, the one error shape, status codes, the endpoint table) and one numbered file per resource (`01-auth.md`, `02-…`). Examples are `http` blocks that `tools/contract-check.mjs` sends, in file order, to a freshly started mock.
- Node 18 or newer. Commands: `node mock/server.mjs`; in `client/`: `npm ci`, `npm run dev`, `npm run build`, `npx vite preview`; contract: `node tools/contract-check.mjs --base http://localhost:3001` (mock restarted first).
- Sample data: only `mock/data/`. It tells the brief's example (section 3.4): Student A applies for Content and for Communications, making A01 and A02. One campaign and one timeline on every screen.
- Interface text in English, as in the brief (button names the marking script presses: Publish Campaign, Shortlist Candidate, Approve & Confirm Schedule…). People's names are Vietnamese. The Markdown deliverables are in English.

## The contract comes first

1. Write or change the endpoint in `docs/api/` and commit it.
2. Make the mock answer it exactly as written and commit that.
3. Only then ask the assistant to connect a screen to it, giving it the contract file as the thing to follow.

- Call only the endpoints in the contract. If a screen needs an endpoint or a field that is not there, **stop and say so**; do not invent one.
- Never edit `docs/api/` or `mock/` unless the request asks for exactly that change. After every assistant change, run `git diff -- docs/api mock`; an unrequested change there is rejected and logged.
- Once front-end code calls an endpoint, every later change to it gets a line in that file's `## Changes` section: date, what changed, why.
- Front-end requests use relative paths only (`/api/applications`), through the one API helper in `client/src/`, which adds `Authorization: Bearer <token>` and reads the error shape. `client/vite.config.js` forwards `/api` to `http://localhost:3001` in both `server.proxy` and `preview.proxy`.

## Always

- Every piece of data on a main-flow screen comes from the API. Counts (statistics, Proposed/Conflict/Unassigned) are computed from the API's answer, never typed in.
- Every screen that loads data shows a loading state, an error with a Retry button (Retry reloads the data without reloading the page), and an empty state (in `empty` mode the counts read 0).
- One request per thing a screen loads; the search box debounces or cancels (`AbortController`). After an action (Shortlist, Save Changes…) the screen updates from the API's answer, without a page reload.
- Every route in `FRONTEND.md` → *Routes* opens directly and after a reload, and loads its own data. Unknown paths show a not-found screen. Signed out, a protected route goes to sign-in and back to that route afterwards; a role opening another role's route is turned away.
- The signed-in user and the token live in one context read through a hook (`useAuth`); the role comes from the sign-in answer, never from the URL. Signing out clears both.
- Forms: a visible `<label>` on every input; check the contract's limits before sending; after the first try, one message per field next to it, tied with `aria-describedby` and `aria-invalid`; a `400` from the API shows its field messages on the matching fields; typed values stay after an error; the submit button is disabled while a request is out. The application form refuses a non-PDF CV, a CV over 5 MB and a statement over 300 words before sending.
- Responsive and semantic, as in PA#2: usable at 360, 768 and 1280 px with no horizontal scroll; standalone buttons and links at least 44 px tall; wide tables scroll inside their own wrapper; landmarks (`header`, `nav`, `main`, `footer`), one `<h1>` per screen, no skipped heading level; actions are `<button>`, moving is a router `<Link>` (`<a href>`) or a form submit.
- Status is never shown by colour alone: every badge has its word.
- A01 and A02 stay separate applications: a decision on one never changes the other.
- Commit before each request to the assistant, so each of its changes is its own diff.
- After each assistant session: paste the exact prompt into your `brief/pa3/brief-<ID>.md` and add an entry to your `ai-log/pa3/AI-LOG-<ID>.md` (Tool, Asked for, Kept, Changed, Rejected, Checks, Commit), then commit them with the work.
- Before saying a step is done: open its routes directly at 360/768/1280, run the mock in all four modes, read the mock's request log, run `contract-check` on a fresh mock.

## Fix these (from the brief, must hold on every screen)

- One timeline on every screen (open, close, interview day in that order).
- Each screen has its own title (the review screen never says "Create Recruitment Campaign · DRAFT MODE").
- The application drawer and the list are both readable at every width; the drawer never covers the list.
- Counts add up, computed from the API's data.
- A Conflict is a real overlap and names what it overlaps with.
- No person is both an applicant and an interviewer.
- Nothing says "verified" (university verification is under *Not Building*).
- No template footer (no "©", Privacy Policy, Terms of Service, Support Center).

## Never

- No data written into components for main-flow screens; no arrays of sample data in `client/src/`.
- No absolute API URLs (`http://localhost:3001/...`), no endpoint or field that is not in the contract.
- No edit to `docs/api/` or `mock/` that the request did not ask for; no change to a contract that front-end code already calls without a `## Changes` line.
- No `npm install` for the mock; no npm package imported by `mock/`.
- No new dependency without asking Minh first; every dependency is listed in `FRONTEND.md` → *Libraries* with its reason. No CDN, no Tailwind, no icon fonts.
- No fixed px widths on layout boxes, no `overflow-x: hidden` on `html`/`body`/page wrapper, no `!important`, no text under 16 px.
- No `<div>` or `<span>` acting as a button or link; no `onClick` navigation where a `<Link>` belongs; no `href="#"`.
- No lorem ipsum. Nothing from *Not Building*: multiple clubs, account registration or recovery, university verification, SSO, AI ranking, analytics dashboards, chat.
- No `node_modules/` or `.env` in Git. `client/dist/` is built, not committed; it goes into the hand-in zip.
- Never edit the PA#2 files listed at the top or `docs/pa1/`.
- Never edit another member's files, brief or log; never rewrite pushed history (`--amend`/`rebase` of pushed commits, `push --force`); never `git add .` — add the exact files.
- Never invent checks, dates, commits, team decisions or product-owner answers in logs or reports.

## Product owners

Questions go under the post "ClubFlow — questions for the product owners" in the course Facebook group, starting with `#WAD24KTPM1`. Every decision a screen relies on is cited in `FRONTEND.md` → *Product owner decisions* with its link. They cannot remove a step C1–C11.

## Git

- Set your identity once: `git config --global user.name "<full name>"`, `git config --global user.email "<student ID>@student.hcmus.edu.vn"`. The zip carries these, not the GitHub account.
- Everyone commits on `main`. Before pushing: `git pull --rebase`, then `git push`. If a rebase stops on a conflict, do not force anything; ask Minh.
- Order: the contract of an endpoint, then its mock, each committed before the front-end code that calls it. Then at least one commit per step or group of steps.
- Conventional Commits in English: `<type>(<scope>): <what changed>`.
  - types: `feat`, `fix`, `style`, `docs`, `chore`, `refactor`, `test`.
  - scopes: `api` (contract), `mock`, `client`, `auth`, `campaign`, `apply`, `review`, `schedule`, `interview`, `results`, `brief`, `log`, `frontend`.
  - examples: `docs(api): add GET /api/applications with filters`, `feat(mock): answer GET /api/applications`, `feat(review): application list with filters (C7)`.
- Never a message like "update".

## Design and motion in `client/`

- Design skills, when available on your machine:
  - `ui-ux-pro-max` for layout, colour, typography, accessibility and responsive review of every screen.
  - `frontend-design` for the visual direction of a screen (spacing, hierarchy, details), applied to the real ClubFlow content.
  - `design-taste-frontend` only for the public campaign page (C1), which visitors see before signing in; not for the signed-in app screens.
  - `dataviz` before any chart, stat tile or counter (statistics in C7, schedule counts in C8).
  - `webapp-testing` or the Playwright MCP to check the result in a browser at 360, 768 and 1280 px.
- If a named skill is unavailable, say so and use these rules. Skill advice never overrides the rubric, the brief or these rules.
- Visual style: modern minimalism as in PA#2. White cards with a soft border and shadow on a light grey page; blue only for the one primary button, links and the current step; status colour only where it carries meaning. Colours only from the tokens in `client/src/styles/`; every text/background pair passes 4.5:1.
- Animation library: Motion (`motion` package, `import { motion } from "motion/react"`), installed with npm and bundled into `client/dist/`. No CDN. It is listed in `FRONTEND.md` → *Libraries* with its reason. No second animation library.
- Use motion only where it explains a change: the CV drawer opening beside the list (C7), moving between screens, loading skeletons, a row changing status (Shortlisted, Rejected, Proposed, Conflict, Unassigned), the result notification (C11), and an optional entrance on the public campaign page (C1).
- Keep it short: 150–300 ms, ease-out, opacity and transform only. No looping or decorative animation on main-flow screens.
- Respect `prefers-reduced-motion`: wrap the app in `<MotionConfig reducedMotion="user">`, so animation turns off for users who ask for it.
- Motion must never: hide data while it waits (content is in the DOM and readable as soon as the API answers), cause horizontal scroll at 360 px, cover the list with the drawer, shrink a tap target under 44 px, or delay a button so a click is lost.

## Internal files

`PA2-checklist.*`, `PA2-meeting-prep.*`, `task_plan.md`, `findings.md`, `progress.md` are internal planning files, ignored by Git.
