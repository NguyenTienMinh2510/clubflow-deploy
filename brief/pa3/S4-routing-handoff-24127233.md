# S4 routing handoff — PR #79

> 27 November update: Minh registered the actual routes; #79 was approved at 3458121 and merged as 64df289. #37 is closed. The candidate/blocker account below is historical. Current production evidence is in evidence/completion-s4 and AI-LOG entry 26.


Owner of the pages: Nguyen Truong Son (24127233). Shared integration owner: Nguyen Tien Minh. Date: 26 November 2026 (UTC+7).

The owned C5/C6 implementation and candidate checks are available on `apply/37-application-submission`. **Production integration is BLOCKED** until Minh applies the shared changes below and verifies the actual branch build. The requester explicitly confirmed that Son has no authorization to change shared files. `App.jsx`, `FRONTEND.md`, shared styles, auth, API helpers and package/config files remain untouched by Son.

## 1. Imports in `client/src/App.jsx`

Add beside the existing page imports; preserve every existing import/route, including any independently integrated C1/C3/C4 work:

```jsx
import ApplicationSubmit from './pages/ApplicationSubmit.jsx'
import MyApplications from './pages/MyApplications.jsx'
import ApplicationDetail from './pages/ApplicationDetail.jsx'
```

These are default exports. Each imports its co-located `ApplicantApplications.css`; no shared CSS import or dependency is needed. `RequireRole`, `Link` and `NavLink` already exist in `App.jsx`.

## 2. Routes inside the existing `<Routes>`, before `*`

```jsx
<Route path="/applicant/apply" element={<RequireRole roles={['applicant']}><ApplicationSubmit /></RequireRole>} />
<Route path="/applicant/applications" element={<RequireRole roles={['applicant']}><MyApplications /></RequireRole>} />
<Route path="/applicant/applications/:applicationId" element={<RequireRole roles={['applicant']}><ApplicationDetail /></RequireRole>} />
```

The parameter name must be `applicationId` because `ApplicationDetail` reads that name through `useParams`. Keep the shared guard responsible for authentication and wrong-role redirection. The pages must not be registered as public routes.

## 3. Applicant navigation

Inside the existing signed-in header navigation, next to Applicant Notifications:

```jsx
{user.role === 'applicant' && <NavLink to="/applicant/applications">My applications</NavLink>}
```

Inside `RoleHome`, add an Applicant-only entry alongside the existing role-specific links:

```jsx
{role === 'applicant' && <p><Link className="btn" to="/applicant/applications">My applications</Link></p>}
```

No auth-context, role-home URL or sign-in implementation change is required. C6 already links to `/campaign`; that destination belongs to C1 #75. Do not replace another member's home screen or introduce a C5 placeholder.

## 4. Rows for `FRONTEND.md` → Routes

Add after the existing `/applicant` row:

| Path | Role | Steps | Endpoints |
|---|---|---|---|
| `/applicant/apply?campaignId=...&positionId=...` | applicant | C5, after C1 Apply | `GET /api/campaigns/:campaignId`, `GET /api/auth/me`, `POST /api/applications`; duplicate recovery uses own `GET /api/applications` |
| `/applicant/applications` | applicant | C6 | `GET /api/applications` |
| `/applicant/applications/:applicationId` | applicant | C6, after C5 or for an existing own application | `GET /api/applications/:id`, on-demand `GET /api/applications/:id/cv` |

C5 without one unambiguous `campaignId` and `positionId` displays “Choose a campaign position” with recovery links. An unknown/unavailable position displays an explanation. Missing/foreign detail IDs display the API's error and Retry, never a blank screen. C6 list works before any submission and displays an empty state.

## 5. C1 compatibility and production verification

The final C5 URL is **`/applicant/apply?campaignId=...&positionId=...`**, matching `PublicCampaign` at C1 head `c50a698`. C1 #75 is still separate from this branch. Its existing `applicationPath` default already matches; Son requests no C1 source change.

The temporary combined build successfully followed C1 Apply → actual Sign in → C5, retaining both IDs. That is candidate evidence, not proof that production `App.jsx` registers either C1 or S4.

After applying the shared patch, Minh should verify the actual PR branch's production preview:

1. Open and reload the three S4 paths directly at 360/768/1280. Verify one request per loaded resource and Applicant navigation.
2. Open each path while signed out; use actual sign-in and verify return to the original path/query. Executive/Interviewer must be redirected to their own homes before S4 resource reads.
3. With the actual C1 route available, follow Apply → sign-in → the real C5 form. Preserve the pending C1 PR's ownership/history.
4. Check representative normal/slow/error/empty states on the registered routes, then build/lint. Owned-page candidate evidence and boundaries are in `S4-verification-24127233.md`.
5. Keep #79 Draft until real routing/build acceptance is recorded. Minh reviews the final head; Anh performs X1 after merge. No self-merge or reused S3 approval.

PR #78 separately contains Prompt/entry 22. This branch contains Prompt/entry 23 and its clarification. If main incorporates #78, retain both complete append-only histories when synchronizing; do not duplicate, squash, rebase or overwrite either record.
