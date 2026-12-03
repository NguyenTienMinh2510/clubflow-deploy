# Session handling review — 3 December 2026

PR #151 head 7f2b887cc16672f8dcd774dc6f947d242bc08a7e. Fresh npm ci, lint (existing three warnings), production build (bundle-size warning), Vite preview, real Express campaign backend 60ebf88 after shared-error #145, dedicated session151 DB/uploads. provenance.json records the whole dist hash manifest and actual PostgreSQL isolation receipt. No new dependency or application source change.

## Positive behavior

Three-width browser traversal at 360/768/1280: an invalid stored token is cleared, the server's session message appears on sign-in, wrong-password sign-in returns 401, valid login returns to the protected campaign editor, and there is no horizontal overflow. Screenshots were visually inspected. These three records come from the earlier traversal, explicitly retained in positive-checks.json; the later race-only run does not claim to rerun them.

## Reproduced defect

1. Sign in to the protected campaign editor using secret A.
2. Restart the real API on the same disposable DB with secret B.
3. Request Preview Campaign, capture its actual 401 and delay delivery.
4. Use the app's Sign out, then sign in successfully with secret B; a new valid token is stored.
5. Deliver the unchanged old 401.

Actual: the new session is deleted and the browser returns to /sign-in. The API helper calls a global signOut without binding the failure to its request token. Requested changes: pass that token to the handler, compare with the active session, and add a regression before the fix. Same-session expiry must continue working. The browser intercept changes delivery timing only, not response status/body or application source.

## Runner provenance and limits

The final targeted race run completed with zero page errors and the observed defect; see session-race-diagnostic.txt/results.json. Earlier runner attempts incorrectly navigated via full reload (which cancels pending requests), assumed a fixed post-login URL, or hit readiness limits. Those runner errors are not product findings; retained failure records disclose them. The final runner uses SPA sign-out/re-login, waits for the new authenticated header, releases pending routes during cleanup and allows cold server startup. Source/build is unchanged throughout. Run it only with disposable DB/uploads; its recorded local worktree paths/port must be adapted for replay.

This review is AI-assisted. No human gate, full C1–C11 integration, final-main restart acceptance or #100 completion is claimed. The source fix belongs to Minh; the reviewer changed no shared helper/auth/layout file.
