# PROTOTYPE.md — ClubFlow PA#2

## 1. Team
- Phạm Nhựt Anh — 24127014
- Nguyễn Tiến Minh — 24127079
- Nguyễn Trường Sơn — 24127233

## 2. How to open it

Open `index.html` directly from the repository folder (double-click). No network connection is needed: plain CSS, no framework, no CDN, no JavaScript. The lecturer's update of 2026-11-07 also allows React; the team kept static HTML and CSS, so there is no build step and no `dist/` folder.

## 3. Screens

The prototype follows the Executive's main flow from the ClubFlow brief: Create Recruitment Campaign → Application Review → Interview Scheduling. The step bar in the header links to the other two steps on every page.

| File | ClubFlow screen | What the user does there | Links it opens |
|---|---|---|---|
| `index.html` | Screen 1 — Create Recruitment Campaign (`docs/pa1/screen1.png`) | Enters the campaign name, host club, description, opening and closing dates and the submission instructions, then three positions with department, quota, description and requirements; sees Save as Draft, Preview Campaign and Publish Campaign | `review.html` (step bar "Applications", bottom "Applications"), `schedule.html` (step bar) |
| `review.html` | Screen 2 — Application Review (`docs/pa1/screen2.png`) | Reads the campaign summary (12 applications from 11 students: 1 Pending Review, 8 Shortlisted, 3 Rejected), the list of all 12 applications, and A12 Mai Phương Thảo's details (profile, statement, CV, availability, internal note, timeline); sees Shortlist Candidate and Reject | `index.html` (step bar "Campaign"), `schedule.html` (step bar, "Continue to Interview Scheduling") |
| `schedule.html` | Screen 3 — Interview Scheduling (`docs/pa1/screen3.png`) | Reviews the draft interview schedule for the 8 shortlisted applications: stat cards, the conflict between A01 and A02, the reasons confirmation is blocked, scheduling parameters, and the 8-row schedule table | `index.html` (step bar), `review.html` (step bar, "Review it in Application Review", "Back to Application Review") |

## 4. Your design choices (changed since the brief)

The lecturer's update of 2026-11-07 lets each team decide layout, content and colours. The team kept the design it had already set: each page starts from its screen in `docs/pa1/`, keeps the screen's features, and fixes every item on the brief's *Fix these* list. The tables below list each difference and why.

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

### `index.html`

| Difference from `docs/pa1/screen1.png` | Why |
|---|---|
| Opening date Sep 15, 2026 and closing date Oct 30, 2026; the 45-day duration is shown as a hint under the closing date | *Fix these*: one timeline on all pages |
| Submission instructions say nothing about verified student credentials | *Fix these*: university verification is under *Not Building* |
| "Back to Campaigns", breadcrumb and the repeated Save/Publish group at the bottom removed; one Publish Campaign primary button at the top, Save as Draft and Preview Campaign neutral | The campaign list is not built; one clear most important action per page |
| Each position is a `fieldset` with its short name as `legend`; Remove buttons have the position's name for screen readers ("Remove Content Team Specialist") | Clear form structure; several "Remove" buttons would otherwise sound the same |
| Fields stack in one column at 360 px, two columns from 768 px, role title, department and quota in three columns from 1024 px | Layout changes with the screen width |
| "Fields marked with an asterisk (*) are required", time hints under the dates, and a short static-prototype note above the Applications link | The page does not save anything; the note says so instead of pretending |
| The "Workflow State: Draft Configuration Mode" strip (1. Campaign Builder / 2. Published Campaign) and the "DRAFT MODE" tag in the top bar are removed; one Draft badge stays next to the club name | The header step bar already shows where the Executive is; the Published Campaign view is not built |
| The "3 / 5 / 2 Openings" badges and the decorative icons on each position card are removed; the trash icon is a text "Remove" button | The quota is already in the Vacancies Quota field; a text button needs no icon font and says what it does |
| Description, role descriptions and requirements use the wording in `docs/sample-data.md` (for example "lead multimedia storytelling", "help with club event photography", "Canva or Adobe Creative Suite") | One source of sample text for all pages |

### `review.html`

| Difference from `docs/pa1/screen2.png` | Why |
|---|---|
| Title and step say "Application Review", not "Create Recruitment Campaign · DRAFT MODE" | *Fix these* |
| Counts, all 12 applications (A01–A12) and A12's details follow `docs/sample-data.md`; A01 and A02 are two applications from the same student | *Fix these*: the screen's values disagreed with each other |
| A12's details sit below the list at 360 and 768 px and beside it from 1024 px; overlay, backdrop and Close button removed | *Fix these*: the details covered the list; the panel stays readable with JavaScript off |
| No Verified badge, GPA, "First Choice" or average triage time | *Fix these* and *Not Building*; the sample data does not provide these values |
| Avatars and selection checkboxes removed; each row has a text "Review" button and A12 is marked "Current application" | No bulk actions are built; status is shown in words, not colour alone |
| Summary cards in 1 / 2 / 4 columns; position and status filters stack on phones and share a row from 768 px | Layout changes with the screen width |
| The six-column table scrolls inside its own labelled region at 360 px; the long name in A10 wraps | Only the table scrolls, never the page |
| "Deadline: Nov 05, 2026" under the title is removed; the summary says applications closed on Oct 30, 2026 | *Fix these*: one timeline on all pages |
| All 12 applications are shown in one list; "Page 1 of 4 · 24 items" is removed | The campaign has 12 applications in the sample data, so one page holds them all |
| A12 Mai Phương Thảo is shown in the details panel instead of Nguyễn Minh Anh; "Verified Attachments" becomes "Attached CV" and "Executive Reviewer Notes" becomes "Internal note" | A12 is the one application still Pending Review; verification is under *Not Building* |
| Shortlist Candidate is the only primary button; Reject uses the danger style; a secondary "Continue to Interview Scheduling" card explains that only the 8 shortlisted applications appear in the sample schedule | One most important action; shortlisted does not mean accepted |

## 5. Not wired yet

| Control | Page | Treatment |
|---|---|---|
| Export Timetable, Save Changes, Regenerate Schedule | `schedule.html` | `<button type="button">`, no effect |
| Resolve Conflict, Resolve, Edit, + Assign Slot | `schedule.html` | `<button type="button">`, no effect; the schedule is fixed sample data |
| Approve & Confirm Schedule | `schedule.html` | `<button type="button" disabled>`; the blockers are listed next to it. The confirmed (read-only) state is not built |
| Search applicant, interviewer or room; Slot status filter; parameter inputs | `schedule.html` | Labelled inputs that do not filter or recalculate anything |
| Save as Draft, Preview Campaign, Publish Campaign, + Add Position, Remove | `index.html` | `<button type="button">`, no effect; edits are not saved and the 45-day duration is fixed text |
| Search applicant or student ID; position and status filters | `review.html` | Labelled inputs that do not filter the 12 rows |
| Review (per row) | `review.html` | `<button type="button">`; the details panel always shows A12 |
| View CV, Download CV | `review.html` | `<button type="button">`; no file is opened or downloaded |
| Internal note | `review.html` | Can be typed in, but is not saved |
| Shortlist Candidate, Reject | `review.html` | `<button type="button">`; status, counts and the schedule do not change, no notification is sent |

## 6. CSS

Plain CSS, no framework, no network: shared `css/style.css` plus one file per page (`css/index.css`, `css/review.css`, `css/schedule.css`). Font Inter (variable) self-hosted in `fonts/` under the SIL Open Font License; `system-ui` fallback. Spacing scale 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 px as `--space-1` to `--space-8`; page CSS uses only these and the colour tokens. Mobile first, breakpoints `min-width: 768px` and `min-width: 1024px`. Body text 16 px; no `!important`.
