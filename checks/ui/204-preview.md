# ClubFlow UI review · #204

Local review only. Compare with [the baseline](204-before.md). Matching images end in -after.png. C5 has additional c5-cv and c5-times captures for the second and third steps. All 51 after images cover widths of 360, 768 or 1280 CSS px. All use the real seeded API. The preview database is separate from the database used for submitting applications.

| Desktop measurement | Original | Default preview | All editable groups open |
|---|---:|---:|---:|
| C3 height | 4212 | 2016 | 2798 |
| C4 height | 5417 | 3059 | 3782 |
| C7 top edge difference between Page size and Clear filters | 28 | 0 | — |

## How to explain the changes

- C3/C4 use native details and summary. Each position or interviewer keeps the same identity and fields. After validation, revealFormErrors opens groups containing errors and focuses the first invalid control. Save and publish still use the original endpoints.
- C5 keeps the existing values in SubmissionForm. The step selects one visible fieldset. Hidden fieldsets stay mounted so file selection survives Back. Next runs existing checks and filters errors by step. Only the last step constructs FormData and sends a POST. A 400 redirects focus within the form to the first affected step. This is in-memory navigation only.
- C7 separates search from sort and pagination. CSS Grid aligns Clear filters with Page size. The existing URL and drawer logic are unchanged. The remaining changes are scoped to page styles.
- To repeat the review, start from a fresh seed, use the same cases as the baseline, and measure document.documentElement.scrollHeight at a viewport height of 900. Check keyboard order and a closed group with an invalid field. Recheck saved data after reload.

## Checks and limitations

- Client format, lint and production build passed. Three existing warnings in auth.jsx and useApi.js remain. Vite reported a 506.10 kB JavaScript chunk. Server format and lint ran, 110/110 server tests and 5/5 hook tests passed (Git sh on PATH).
- Chrome checked C3/C4 error reveal and focus, post-confirm read-only buttons, and C5 keyboard navigation, invalid email, Enter, non-PDF, oversized PDF, invalid header, 301 words, two windows, Back and file retention. Browser-intercepted 400/409 responses tested error recovery. No POST occurred between steps. The actual API duplicate test returned 409.
- Real flow in Chrome on a separate seed included sign-in, missing campaign name, draft, preview, publish, setup save, A14/A15 submission and duplicate opening A14. Double clicks resulted in one POST per attempt.
- Continued through the real API with A08 marked rejected via the confirm test fixture convention to avoid its seeded unassigned row. Checked statistics, search/sort, export and CV responses, note update, screening, closing, generation, same-applicant conflict, refused confirmation, correction, confirmation, applicant interview, assigned interviewer CV and assessment, published results and two notifications. A14 passed and A15 failed. This combines automation and a fixture. A complete human rehearsal is pending.
- C1 production build with normal, slow, empty and error mocks made one request in each case. The fresh mock contract checker returned 153/169, with all 33 endpoints represented. Three 404s in 04-applications involve A13/A14 (mock starts with A01–A12). Thirteen 409s in 06-assessments and 07-results involve repeated setup operations. No edits to mock, docs/api, tools, server or BACKEND.md.
- No PR, issue post or peer approval. Keep the original final build for the official demo.
