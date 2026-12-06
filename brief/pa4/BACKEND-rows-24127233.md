# BACKEND.md contribution — Sơn (24127233)

Text for Minh to fold into BACKEND.md sections 5 and 6. It describes code at 2d85b49 (PRs #170–#174, which replace #160 and #163–#166) that is **not on main yet**; fold it in only after those merge, and check the test names on main. The R4 test is now named `R4 shortlisting A01 leaves A02 unchanged`.

## Section 5 rows

| Rule | Where | Tests |
|---|---|---|
| R2 | `src/data/applications.js` (`createApplication`), `src/routes/applications.js` (multer limits) | `r2-application-validation.test.js`: `R2 a CV that is not a PDF is refused and nothing is stored`, `R2 a CV one byte over 5 MB is refused and nothing is stored`, `R2 a statement of 301 words is refused and nothing is stored`, `R2 availability outside the campaign slots is refused and nothing is stored`, `R2 applying to a closed campaign is refused and nothing is stored` |
| R3 | `src/data/applications.js` (`createApplication`); `UNIQUE (applicant_id, position_id)` in `db/schema.sql` | `r3-r4-application-independence.test.js`: `R3 second application for the same position returns 409 without records or orphan files`, `R3 another eligible position in the same campaign is allowed` |
| R4 | `src/data/applications.js` (`changeApplication`, updates one application by id) | `r3-r4-application-independence.test.js`: the two `R4` tests (shortlisting A01; internal note on A01) |
| R8 (assessment) | `src/data/assessments.js` (`authorize`, `validate`, `createAssessment`), `src/routes/assessments.js` | `r8-assessments.test.js`: `R8 only the assigned interviewer submits an assessment with the shared clock and exact projection`, `R8 no assessment before the schedule is confirmed, then submission succeeds before interview end`, `R8 an assessment is accepted once and a duplicate cannot overwrite its values or timestamp` |
| S1 | `src/data/applications.js`: positional parameters; `sortBy`/`sortOrder` from allow-lists; search is a literal substring match | `s1-applications.test.js`: `S1 an unknown or injection-like sort is refused with 400 before any state change`, `S1 repeated sort and forged applicant selectors cannot bypass the query allow-list` |
| S4 | Role and ownership checks in `src/routes/applications.js`, `src/data/applications.js`, `src/data/assessments.js` (`authorize`) | `s4-applications-assessments.test.js`: five `S4` tests (other applicant, unassigned interviewer, applicant writes, CV without token, private note in every relevant GET) |
| S5 | `src/routes/applications.js`, `src/data/applications.js` (`createApplication`, `applicationCv`) | `s5-applications-upload.test.js`: five `S5` tests (5 MB plus one byte, HTML named cv.pdf, traversal filename, extension rule, stored traversal path) |

## Section 6 — Uploads

A CV must be a PDF (MIME type, .pdf extension and %PDF- signature) of at most 5 MB. It is received in memory, then written under `UPLOAD_DIR` with a server-generated UUID name; the uploaded name is kept only for display. The file is removed if the database transaction fails. It is served only by `GET /api/applications/:id/cv`, with `Cache-Control: private, no-store`, to the owning applicant, the executive, or the interviewer assigned to that application in a Confirmed schedule who is qualified for the position. A stored path that leaves `UPLOAD_DIR` is refused.
