# PROTOTYPE.md — ClubFlow PA#2

Status (2026-11-05): `schedule.html` is built; `index.html` and `review.html` are in progress (issues #1 and #2). Rows marked *pending* are filled in when those pages are pushed.

## 1. Team
- Phạm Nhựt Anh — 24127014
- Nguyễn Tiến Minh — 24127079
- Nguyễn Trường Sơn — 24127233

## 2. How to open it

Open `index.html` directly from the repository folder (double-click). No network connection is needed: plain CSS, no framework, no CDN, no JavaScript.

## 3. Screens

The prototype follows the Executive's main flow from the ClubFlow brief: Create Recruitment Campaign → Application Review → Interview Scheduling. The step bar in the header links back to earlier steps on every page.

| File | ClubFlow screen | What the user does there | Links it opens |
|---|---|---|---|
| `index.html` | Screen 1 — Create Recruitment Campaign (`docs/pa1/screen1.png`) | *pending (Anh)* | `review.html` |
| `review.html` | Screen 2 — Application Review (`docs/pa1/screen2.png`) | *pending (Sơn)* | `index.html`, `schedule.html` |
| `schedule.html` | Screen 3 — Interview Scheduling (`docs/pa1/screen3.png`) | Reviews the draft interview schedule for the 8 shortlisted applications: stat cards, the conflict between A01 and A02, the reasons confirmation is blocked, scheduling parameters, and the 8-row schedule table | `index.html` (step bar), `review.html` (step bar, "Review it in Application Review", "Back to Application Review") |

## 4. Changed since the brief

### All pages

| Difference from the brief's screens | Why |
|---|---|
| One timeline on all pages: applications open Sep 15, 2026, close Oct 30, 2026; interviews on Nov 7, 2026 | *Fix these*: the screens had Oct 30, Nov 5 and Oct 27 (`docs/sample-data.md` section 1) |
| Applicants, interviewers and the Executive are different people; the Executive is Đặng Hải Yến instead of "Minh Anh" | *Fix these*: Trần Gia Huy and Hoàng Thảo Vy were both applicants and interviewers; "Minh Anh" also resembled the applicant Nguyễn Minh Anh |
| No "Verified" wording or badges | *Fix these*: university account verification is under *Not Building* |
| Footer reads "ClubFlow · Static prototype for PA#2 · sample data only." | *Fix these*: the template footer (© 2025, Privacy Policy, Terms of Service, Support Center) is removed |
| Left sidebar, notification bell, help icon, avatar menu and breadcrumbs removed; the header step bar (Campaign → Applications → Scheduling) is the only navigation | Their links (Dashboard, Help & Support, profile) lead to pages outside the three screens; on a phone the sidebar would need JavaScript or push the content down |
| Modern minimal style: light grey page, white cards with a soft border and shadow, neutral secondary buttons, blue only for the primary button, links and the current step | Clearer hierarchy than the screens' uniform outlined boxes; every text pair passes 4.5:1 and status is never shown by colour alone |
| Font Inter, self-hosted in `fonts/` | Readable Vietnamese diacritics and aligned numbers without a network connection |

### `schedule.html`

| Difference from `docs/pa1/screen3.png` | Why |
|---|---|
| Interview date Nov 7, 2026 instead of Oct 27, 2026 | *Fix these*: the interviews were before the application deadline |
| Counts: 8 shortlisted, 5 Proposed, 2 Conflict (one overlap), 1 Unassigned; the table footer adds up to the 8 rows | *Fix these*: the footer said 6 + 1 + 2 = 9 for an 8-row table with 5 Proposed rows |
| The conflict is a real overlap: Nguyễn Hoài An's A01 and A02 are both at 09:20–09:40; the banner names both and suggests moving A02 to 09:40–10:00 | *Fix these*: the 09:20 conflict overlapped no other row; this follows the brief's example in section 3.4 |
| The Unassigned row shows its reason (no shared time between the interviewer and the applicant) | Brief section 3.5: show why an application is Unassigned |
| New "Before you can confirm the schedule" box; Approve & Confirm Schedule is shown disabled | Brief step 5: confirmation is allowed only with no Conflict, no Unassigned and every application reviewed (A12 is still Pending Review) |
| Rooms and interviewers in the parameters are checkbox lists, interviewers with their availability, instead of "3 Rooms: A, B, C" and "3 Panelists Active" | Each control needs a visible label; availability explains the Unassigned row |
| Time window is two time inputs (start, end) instead of one field | Two labelled inputs, no custom picker |
| The Date column is removed from the table; the date is in the table heading | All interviews are on the same day (one interview date per campaign, brief section 4) |
| Stat cards have a coloured top line and value per status (Shortlisted green, Proposed blue, Unassigned amber, Conflict red); the conflict card lists the two clashing interviews as tinted rows; the blockers list uses status badges | The boxes looked alike and their text had one colour; colour now points to what needs attention |
| Under 1024 px each interview is a card (name and action, status, then position · time · interviewer · room), 1 per row at 360 px and 2 per row at 768 px; from 1024 px it is a table | Nothing scrolls sideways, not even inside the table; a 7-column table at 360 px was long and hard to read |
| Automated Scheduling Parameters is a collapsed `<details>` panel whose summary shows the current values (Nov 7 · 09:00–12:00 · 20 min · 3 rooms · 3 interviewers) | The open form was about 600 px tall on a phone; it opens without JavaScript |
| Stat card notes shortened (for example "No shared free time"); 2 cards per row at 360 and 768 px, 4 at 1280 px; the conflict card and the blockers sit side by side from 1024 px | Shorter cards on phones; layout changes with the screen width |
| Step bar: on phones the three steps share one row without step numbers; numbers come back from 768 px | It wrapped onto two rows at 360 px |

### `index.html`, `review.html`

*Pending (Anh, Sơn).*

## 5. Not wired yet

| Control | Page | Treatment |
|---|---|---|
| Export Timetable, Save Changes, Regenerate Schedule | `schedule.html` | `<button type="button">`, no effect |
| Resolve Conflict, Resolve, Edit, + Assign Slot | `schedule.html` | `<button type="button">`, no effect; the schedule is fixed sample data |
| Approve & Confirm Schedule | `schedule.html` | `<button type="button" disabled>`; the blockers are listed next to it. The confirmed (read-only) state is not built |
| Search applicant, interviewer or room; Slot status filter; parameter inputs | `schedule.html` | Labelled inputs that do not filter or recalculate anything |
| *pending* | `index.html`, `review.html` | |

## 6. CSS

Plain CSS, no framework, no network: shared `css/style.css` plus one file per page (`css/schedule.css`, …). Font Inter (variable) self-hosted in `fonts/` under the SIL Open Font License; `system-ui` fallback. Spacing scale 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 px as `--space-1` to `--space-8`; page CSS uses only these and the colour tokens. Mobile first, breakpoints `min-width: 768px` and `min-width: 1024px`. Body text 16 px; no `!important`.
