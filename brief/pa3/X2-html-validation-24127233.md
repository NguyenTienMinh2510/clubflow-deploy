# X2 rendered HTML validation - 27 November 2026

**Result: PASS - 28 rendered documents, 0 errors, 0 warnings.** HTML validation completes the remaining technical X2 acceptance item. The existing 14 functional groups are retained, not rerun. Tested application: exact main **64df2897a0b6131a10a4de291caaac3a3b0be7c3**, which is still origin/main. The documentation branch has no runtime diff from it.

## Acceptance and local checker decision

PA3 rubric page 6 says the marker runs the W3C checker on rendered main-screen HTML. Criterion 6 on page 8 requires zero checker errors and explicitly rejects relying on dist/index.html. Neither section mandates the hosted validator.w3.org URL or online execution. Team Appendix A repeats rendered-HTML checking. Issue #49's audit checklist adds browser-based validation.

The upstream [Nu project](https://github.com/validator/validator) explicitly distributes the same checker as a local HTTP service with a [browser UI](https://validator.github.io/validator/docs/vnu-server.1.html). Therefore this run uses its **official unmodified local browser UI**, at http://127.0.0.1:8891/, in addition to one CLI batch. This satisfies the browser method without substituting an unrelated linter. This is an interpretation of the actual written requirements, not a claim of an additional teacher/PO approval. The historical online HTTP 403 remains true, but is no longer a blocker to the written checker/browser requirement. [Acceptance source excerpts and rubric hash](evidence/x2-html-validation/acceptance-sources.json).

## Validator identity

- Version: **26.11.26 (21f3003)**, full release commit **21f300308ed813256a6814a3e23ceadebf5ad062**.
- Official asset: vnu.windows.zip, asset ID 796948117, [release latest](https://github.com/validator/validator/releases/tag/latest), published 2026-11-26T17:22:52Z.
- SHA-256: a4af64b4adc5c9878d79179930d6848fe4570a17b1f739b58164db9ccca78fd9, exactly matching the digest returned by GitHub's official release API.
- The Windows distribution includes its own Java runtime. System Java is 8 and was not changed. Download/extraction remains in ignored .playwright-mcp/vnu-official; no binary, dependency, lockfile or package change is committed.
- [Full provenance and commands](evidence/x2-html-validation/validator-provenance.json). The mutable latest label is pinned here by the actual version, release commit, asset ID and SHA-256.

## Screens and results

| Step | Routes / states | Documents | Errors | Warnings |
|---|---|---:|---:|---:|
| C2 | /sign-in initial and required errors; /executive, /applicant, /interviewer homes | 5 | 0 | 0 |
| C8 | /executive/schedule: no draft, draft, slot-edit form, real overlap, Confirmed, empty, error | 7 | 0 | 0 |
| C9 | /executive/schedule/confirm: no draft, draft blockers, Confirmed, empty, error | 5 | 0 | 0 |
| C11 | /executive/results before Confirm, undecided, Published, empty, error; /applicant/notifications Published, empty, error | 8 | 0 | 0 |
| Supporting C6 | /applicant/applications, /applicant/applications/A01 Pass and /applicant/applications/A02 Fail | 3 | 0 | 0 |
| **Total** | **28 distinct actual rendered documents** | **28** | **0** | **0** |

Capture uses the original Vite production build from an isolated exact-main worktree and the original mock. Authentication is obtained from its real login API to focus only on HTML collection. Prerequisite scheduling/confirmation/publication states are prepared using documented APIs; no fixture/seed, route adapter, response injection or source modification is used. Empty/error rendering comes from actual fixed mock modes. This is state preparation and DOM collection, not another run of the 14 functional assertions.

After React/API rendering settles, Playwright reads document.documentElement.outerHTML. The captured markup, including React/router data attributes, dynamic forms/tables, scripts and inline styles, is preserved unchanged; only the document doctype is prepended. Each source snapshot has its own SHA-256 in the [capture manifest](evidence/x2-html-validation/capture-manifest.json). No validation message filtering, errors-only setting, language-detection suppression or exit-code override is used.

One early pre-publication notification capture reused the empty-mode filename. Its overwritten manifest entry was explicitly discarded rather than counted or fabricated; the 28 surviving unique files all match their recorded SHA-256. The collector now uses a unique name for that optional additional state. The retained empty-mode and Published notification documents cover the route; the discarded capture is not part of the 28 PASS claim.

## Evidence and reproduction

- [Summary with every source, state, version, errors/warnings and browser result](evidence/x2-html-validation/validation-summary.json).
- [Raw default CLI JSON](evidence/x2-html-validation/cli-results.json): messages=[]; process exit 0. CLI stderr is retained separately.
- Every snapshot was also pasted into the local service's browser **text input** and submitted with **Check**. All 28 UI responses state that checking completed with no errors or warnings. Browser result HTML, visible text and screenshots are under evidence/x2-html-validation/browser-results. C8 slot-edit and C11 Published result screenshots were visually inspected.
- [Example C8 slot-edit result](evidence/x2-html-validation/browser-results/c8-edit-slot.png), [C11 Published result](evidence/x2-html-validation/browser-results/c11-published.png).
- Capture/build/mock logs and the actual collector/validation scripts are retained alongside the results. The scripts use the existing Playwright installation, not a new project package.

Using the unpacked official distribution, the essential commands are:

```text
java.exe nu.validator.client.SimpleCommandLineValidator --version
java.exe nu.validator.client.SimpleCommandLineValidator --format json --stdout <rendered-directory>
java.exe -Dnu.validator.servlet.bind-address=127.0.0.1 nu.validator.servlet.Main 8891
```

In a browser, open http://127.0.0.1:8891/, choose Check by -> text input, paste a retained rendered/*.html file unchanged and press Check. The Java executable above is from the downloaded official runtime image, not system Java 8. No online-host PASS is claimed.

## Workflow outcome

No HTML errors or warnings were found, so there is no teammate code finding or unauthorized fix. All four additional checklist items in #49 now have evidence: commit ordering, pre-step routes, zero-error browser checker results and six wrong-role pairs. The previously passed 14 groups remain valid on unchanged main. X2 #49 is now CLOSED as completed after evidence publication and the [final per-item result](https://github.com/NguyenTienMinh2510/clubflow/issues/49#issuecomment-7206912071). All four audit checkboxes are checked. Validation evidence commit: ec9d226e6ddc8dbfe190e8266514daaeb0b4397f; PR #82 remains open for peer review.

#47 remains open under Minh's ownership; its implementation is already merged via #69 and the real C6 handoff via #79 was exercised in the retained X2 results. Completing the performed cross-check does not close or certify Minh's administrative task, merge #80/#81, or declare PA3 submission complete. Documentation PR #82 still requires peer review/merge under the normal workflow.
