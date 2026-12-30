# ClubFlow — Front end

## 1. How to run it

Use Node.js 22.12 or newer for the client. Node.js 20.19 or newer in the 20.x line also works with the locked Vite and lint packages. The mock and contract checker run on Node.js 18 or newer without package installation. From the repository root:

```sh
# terminal 1 — the mock API on http://localhost:3001 (no npm install)
node mock/server.mjs
# other modes: MOCK_MODE=slow | error | empty  (PowerShell: $env:MOCK_MODE='slow'; node mock/server.mjs)

# terminal 2 — the app
cd client
npm ci
npm run dev          # http://localhost:5173

# preview the build
npm run build
npx vite preview     # http://localhost:4173
```

Both `npm run dev` and `npx vite preview` forward `/api` to the mock (`client/vite.config.js`).

Check the contract against a freshly started mock: `node tools/contract-check.mjs --base http://localhost:3001`.

## 2. Demo accounts

| Name in examples | Role | E-mail | Password |
|---|---|---|---|
| exec | Executive | exec@clubflow.test | exec-demo |
| studentA | Applicant (A01 Content, A02 Communications) | studenta@clubflow.test | studenta-demo |
| int-content | Interviewer for Content | int-content@clubflow.test | int-content-demo |
| int-comms | Interviewer for Communications | int-comms@clubflow.test | int-comms-demo |
| int-events | Interviewer for Event Operations | int-events@clubflow.test | int-events-demo |

## 3. Routes

| Path | Role | Steps | Endpoints |
|---|---|---|---|
| `/` | anyone | – | none: the landing page, with links to sign in and the campaign |
| `/campaign` | anyone | C1 | `GET /api/campaigns` |
| `/sign-in` | anyone | C2 | `POST /api/auth/login`, `GET/POST /api/auth/google` |
| `/sign-up` | anyone | – | `POST /api/auth/sign-up`, `GET/POST /api/auth/google`, `POST /api/auth/register` |
| `/executive` | executive | C2 | `GET /api/auth/me` |
| `/executive/campaign` | executive | C3 | `GET /api/executive/campaigns` to select the campaign, then the same endpoints as the edit route |
| `/executive/campaigns/new` | executive | C3, step 1 | `GET /api/executive/campaigns`, `GET /api/campaigns` (club name), then `POST /api/executive/campaigns` and `PUT /api/executive/campaigns/:campaignId/draft` on the first save |
| `/executive/campaigns/sab-2026/edit` (pattern `/executive/campaigns/:campaignId/edit`) | executive | C3 | `GET /api/executive/campaigns/:campaignId`, `PUT /api/executive/campaigns/:campaignId/draft`, `POST /api/executive/campaigns/:campaignId/{preview,publish,close-applications}` |
| `/executive/campaigns/sab-2026/publish` (pattern `/executive/campaigns/:campaignId/publish`) | executive | C3, step 3 after C4 | `GET /api/executive/campaigns/:campaignId` and `/{interview-setup,interviewers}` under it, `POST /api/executive/campaigns/:campaignId/publish` |
| `/executive/applications` (optional `campaignId` and `applicationId` queries) | executive | C7, after campaign publication | `GET /api/campaigns`, `GET /api/campaigns/:campaignId/schedule`, `GET /api/applications`, `GET /api/applications/statistics`, on-demand `GET /api/applications/:id`, `GET /api/applications/:id/cv`, `GET /api/applications/export.csv`, `PATCH /api/applications/:id/note`, `PATCH /api/applications/:id/screening` |
| `/executive/schedule/confirm` | executive | C9, after C8 | `GET /api/campaigns`, `GET /api/campaigns/:campaignId/schedule`, `POST /api/campaigns/:campaignId/schedule/confirm` |
| `/applicant` | applicant | C2 | `GET /api/auth/me` |
| `/applicant/apply?campaignId=sab-2026&positionId=p-content` (pattern `/applicant/apply?campaignId=:campaignId&positionId=:positionId`) | applicant | C5, after C1 Apply | `GET /api/campaigns/:campaignId`, `GET /api/auth/me`, `POST /api/applications`, `GET /api/applications` on duplicate |
| `/applicant/applications` | applicant | C6 | `GET /api/applications` |
| `/applicant/applications/A01` (pattern `/applicant/applications/:applicationId`) | applicant | C6, after C5 or for an existing application | `GET /api/applications/:id`, `GET /api/applications/:id/cv` on request |
| `/executive/schedule` | executive | C8, after C4 and C7 | `GET /api/campaigns`, `GET /api/executive/campaigns/:campaignId/{interview-setup,interviewers,rooms}`, `GET/PATCH /api/campaigns/:campaignId/schedule`, `POST /api/campaigns/:campaignId/schedule/generate` |
| `/interviewer` | interviewer | C2 | `GET /api/auth/me` |
| `/interviewer/interviews` | interviewer | C10, after C9 | `GET /api/interviews` |
| `/interviewer/interviews/I-A01` (pattern `/interviewer/interviews/:interviewId`; signed in as `int-content`) | assigned interviewer | C10, after C9 | `GET /api/interviews/:id`, `GET/POST /api/interviews/:id/assessment`, `GET /api/applications/:id/cv` on request |
| `/executive/interview-setup` | executive | C4 | `GET /api/executive/campaigns` to select the campaign, then the same endpoints as the campaign setup route |
| `/executive/campaigns/sab-2026/interview-setup` (pattern `/executive/campaigns/:campaignId/interview-setup`) | executive | C4 | `GET /api/campaigns/:campaignId`, `GET /api/executive/campaigns/:campaignId` and `/{interview-setup,interviewers,rooms}` under it, `PUT /api/executive/campaigns/:campaignId/interview-setup` |
| `/executive/results` | executive | C11, after C9 | `GET /api/campaigns`, `GET/PATCH /api/campaigns/:campaignId/results`, `GET /api/interviews/:id/assessment` on demand, `POST /api/campaigns/:campaignId/results/publish` |
| `/applicant/notifications` | applicant | C11 | `GET /api/notifications` |

Signed out, a protected route goes to `/sign-in` and comes back after signing in. Opening a route for another role sends the signed-in user to their own home.

In C8, save the draft before choosing **Continue to schedule confirmation**. After confirmation, **View confirmed schedule** opens the read-only C9 screen.

Any other path shows the not-found screen.

### Components

- `CampaignPicker` (`client/src/components/CampaignPicker.jsx`, paired with `useCampaign`): switches the active campaign on executive screens when more than one campaign exists. Campaign editor and interview setup read the campaign list from `GET /api/executive/campaigns` (including drafts); screening, scheduling, schedule confirmation and results read published campaigns from `GET /api/campaigns`. The choice is kept in `?campaignId=` and `sessionStorage`.
- `CampaignSteps` (`client/src/components/CampaignSteps.jsx` + `.css`): the three steps of a draft campaign: details and positions, interview times, review and publish. **Next** saves the page and opens the following step; earlier steps are links. A published campaign has no steps and keeps Preview and Publish in the editor.
- `TimeGrid` (`client/src/components/TimeGrid.jsx` + `.css`): hour-by-hour time grid used on interview setup (`C4`) for offered windows and interviewer availability, supporting click, mouse drag across cells, clicking an hour to toggle the whole row, and quick-fill/clear buttons. For offered windows the grid is folded under **Pick single times**; above it are From/To lists and one removable chip per range. Applicant availability (`C5`, `/applicant/apply` step 3) reuses the same grid styles and interactions for offered windows only, with **Select all** and **Clear all**.
- `DateTimeField` (`client/src/components/DateTimeField.jsx` + `.css`): native date picker paired with a half-hour time selector (plus `23:59`), used for opening and closing timestamps in `CampaignTimeline`.
- `CampaignTimeline` (`client/src/components/CampaignTimeline.jsx` + `.css`): opening, closing and interview dates as three points on a line in the campaign form. A point opens a small panel with its native field and a month to click.
- `FormSection` (`client/src/components/FormSection.jsx` + `.css`): a form block with a tinted heading, an icon and a text badge saying how much is filled in; used in the campaign form and interview setup.
- `ColumnFilter` opens a native popover for search or single-choice filters in the screening and scheduling tables. `FilterSummary` shows matching counts and removable filters.
- `GoogleButton` (`client/src/components/GoogleButton.jsx` + `.css`): always shown on `/sign-in` and `/sign-up`. When `GET /api/auth/google` returns a `clientId`, it loads Google Identity Services on demand and renders Google's button; otherwise it shows a placeholder button that explains Google is not connected yet when clicked.
- `LanguageSwitch` (`client/src/components/LanguageSwitch.jsx`): switches the interface between English and Vietnamese without a reload, so typed text stays. `client/src/lib/i18n.js` holds the language (`localStorage`; the first visit follows the browser), `t()` for interface text, `fromServer()` for API sentences and `dateFormat()`. The English sentence is the key; translations are in `client/src/locales/vi/`. Text people enter is never translated.
- Assessment panel on `/executive/results`: each row with a submitted assessment has a **Read assessment** button that loads `GET /api/interviews/:id/assessment` on demand and shows the interviewer's recommendation, 1–5 scores, submission time and written comment.

## 4. Business rules

What the screens and the server follow.

| Topic | Decision |
|---|---|
| Editing after Published; closing early | The Executive may still edit a published campaign while it accepts applications: add positions, change quotas, extend or **close applications early**. Positions that have applications stay. The interview date and the time windows offered to applicants lock when the first valid application arrives. After the schedule is Confirmed, the campaign, applications and schedule are read-only. |
| Time zone and closing time | Vietnam time (UTC+7). Applications are accepted before the closing moment and refused from that moment on; a closing date alone means 00:00 of the next day. |
| First-fit scheduling | Only Shortlisted applications, in submission order (application id breaks ties); earliest slot first; interviewers and rooms in a fixed order; no valid combination → Unassigned with its reason. No global optimisation. |
| Application form | Required: full name, student ID, faculty, e-mail, phone, prefilled from the account; e-mail and phone editable, the other three read-only. |
| Applicant availability | The Executive sets the interview date and the time windows; each applicant picks **at least three distinct windows** from that list. The interview slot is assigned later by scheduling. |
| Assessment | One per completed interview by the assigned interviewer; a written assessment is enough; 1–5 scores (fit, communication, motivation) and a Pass/Fail recommendation are optional. Editing a sent assessment is optional (only before results are published). |
| Final decision | The Executive may record Pass/Fail without an assessment; the screen shows that the assessment is missing or the applicant was absent. |
| Publishing results | All at once for the campaign, when every Shortlisted application has Pass/Fail and every interview case is handled; not in batches. A missing assessment alone does not block it. |
| Applicant after CV rejection | Sees "Rejected at CV screening" on that application, with the reason if the Executive gave one; internal notes stay private. |
| When the applicant sees the CV screening status | The applicant sees Pending Review, Shortlisted or Rejected as soon as the Executive saves the decision; only the final Pass/Fail waits for Publish Results. The business description separates the applicant's *status* from *published results* and has no separate step for publishing CV screening results; the Q6 reply's "once CV screening results are published" is read as that saved decision. |
| Notifications | In-app only; e-mail is out of scope. |
| Withdraw or edit an application | Optional; if built, only while the campaign accepts applications and before the application is reviewed. A confirmed schedule is read-only. |
| CV access | PDF, at most 5 MB. Applicants see only their own CV, interviewers only the CVs of assigned applications, the Executive the CVs of the campaign, also when the file URL is opened directly. |

## 5. Libraries

| Library | Why |
|---|---|
| React + Vite | Component UI with a fast build |
| React Router (`react-router-dom`) | Routes for every screen, protected routes, Back button; `BrowserRouter` |
| Motion (`motion`) | Short transitions (drawer, status changes, notifications), off when the user prefers reduced motion |
| Plain CSS | Tokens, spacing scale and self-hosted Inter; no CSS framework |
| Google Identity Services (`https://accounts.google.com/gsi/client`) | Loaded once on demand by `GoogleButton` (always shown on `/sign-in` and `/sign-up`) when `GET /api/auth/google` returns a `clientId`, to render Google's sign-in and sign-up button for school student accounts |
