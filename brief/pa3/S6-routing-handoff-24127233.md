# S6 / C10 integration handoff — issue #39

> 27 November update: the routes are registered on this branch. The old candidate/integration-blocker account below is historical. See [current production follow-up](S6-completion-24127233.md) for the review fix, actual production checks and remaining main-conflict/approval gates.


Owner of the implementation: Nguyễn Trường Sơn (24127233). Shared router,
navigation and FRONTEND.md owner: Nguyễn Tiến Minh. No shared-file change is
included in this branch. Apply these snippets after bringing in the owned pages.
S4/S5 are independent and do not need to merge first.

## App.jsx imports

```jsx
import InterviewerSchedule from './pages/InterviewerSchedule.jsx'
import InterviewAssessment from './pages/InterviewAssessment.jsx'
```

## Routes inside the existing Routes element

```jsx
<Route path="/interviewer/interviews" element={<RequireRole roles={['interviewer']}><InterviewerSchedule /></RequireRole>} />
<Route path="/interviewer/interviews/:interviewId" element={<RequireRole roles={['interviewer']}><InterviewAssessment /></RequireRole>} />
```

These use the existing `RequireRole`, `useAuth`, `api`, `Link` and layout. Do not
replace `/interviewer` or broaden the allowed roles. The detail parameter is the
canonical opaque interview ID, encoded by the schedule link. Both pages load
their own data on direct entry/reload.

## Header navigation

Add inside the existing signed-in navigation, alongside the role-specific links:

```jsx
{user.role === 'interviewer' && <NavLink to="/interviewer/interviews">My interviews</NavLink>}
```

## RoleHome

Add inside its existing page section:

```jsx
{role === 'interviewer' && <p><Link className="btn" to="/interviewer/interviews">My interviews</Link></p>}
```

## FRONTEND.md → Routes

```markdown
| `/interviewer/interviews` | interviewer | C10, after C9 | `GET /api/interviews` |
| `/interviewer/interviews/:interviewId` | assigned interviewer | C10, after C9 | `GET /api/interviews/:id`, `GET /api/interviews/:id/assessment`, `POST /api/interviews/:id/assessment`, `GET /api/applications/:id/cv` |
```

Keep the existing protected-route/sign-in explanation. No dependency or library
entry is needed. Record that pre-C9 list is empty and unconfirmed/unauthorized
detail is denied with a useful error and a Back link. CV is retrieved through
the bearer-token API helper and downloaded through a revocable Blob URL.

The read projection includes campaign ID, without a campaign name. This UI
displays that ID and never reads Executive-only data. No browser timestamp or
undocumented clock endpoint is used. The form explains the end condition; the
server decides whether a submission is premature. A conflict re-reads the saved
assessment and retains input until the saved record is known. Optional values
are omitted, and recommendations are separate from final decisions.

## Integration acceptance for Minh

Build the actual integrated client and use `vite preview`. Check both routes
directly and after reload at 360/768/1280, sign-in return and wrong-role redirect,
role-only header/home links, all four mock modes and the complete C9 → C10 → C11
path. Confirm the existing shared proxy forwards `/api`. This branch's isolated
candidate is evidence for the exact snippets above, not production integration.
Keep the PR Draft until actual integration is complete and checked. Require
Minh's approval of the final head before merge. Anh's X1 follows merge; X2 is not
part of this change.
