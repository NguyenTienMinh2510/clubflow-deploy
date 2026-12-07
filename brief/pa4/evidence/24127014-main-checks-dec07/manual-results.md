# X1 manual results reported by Anh — 7 December 2026

Anh personally invoked the commands and pasted their output into this chat. Codex prepared the commands, guided interpretation, and transcribed this record at Anh's request. This is **student-executed, AI-guided** evidence, not Tool:none authorship, not an independent observation by Codex of the student's screen, and not a newly executed automated test.

Prepared APIs used exact integrated main `b858f0c722c23bef0e2ada7974fbf6e958d99435`: open-intake API `http://127.0.0.1:57180`, Confirmed-assignment API `http://127.0.0.1:57194`, separate synthetic databases/uploads. No real student's CV was used. At consolidation, main `faa260a` has no server/client/docs-api/mock diff from b858f0c. Updating the evidence branch from main does not claim a new runtime replay.

## Results

| Rule | Command/request personally run | Actual result from supplied output | Conclusion |
|---|---|---|---|
| R2 | `& $caseScript R2`; studentB uploads a real PDF with only `["w-0900"]` | HTTP400, VALIDATION_ERROR, fields.windowIds = Choose at least three distinct interview windows. | Pass: minimum-window refusal response. DB/file atomicity is covered separately by the automated probe, not proved by this output alone. |
| R3 | `& $caseScript R3`; studentA submits Content again | HTTP409, CONFLICT, You already applied for this position (A01). | Pass: duplicate refusal identifies A01. |
| R4 note | `& $caseScript R4`; GET A01/A02, PATCH A01/note, GET both again | Five HTTP200 responses. A01 note changes from Check portfolio examples at interview. to Anh manual X1 note; A02 remains identical with empty note. | Pass: notes belong to individual applications. |
| R4 screening | Read A13/A14; PATCH `/api/applications/A14/screening` with `{"status":"shortlisted"}`; read both again | Before: A13=submitted, A14=submitted. PATCH200. After: A13=submitted, A14=shortlisted. Comparing full A13 responses via ConvertTo-Json -Depth20 -Compress gives `A13 unchanged: True`. | Pass: an actual transition leaves the other application of studentB unchanged. |
| R8 assessment | `& $caseScript R8` on Confirmed API, as int-content | GET200 with assessment:null; POST201 creates AS-I-A01 for u-int-content, comment Anh manual assessment, fit4, recommendation pass; duplicate POST409, This interview already has an assessment. | Pass: assigned submission and duplicate refusal. |
| R8 read-back | GET `/api/interviews/I-A01/assessment` with int-content login after duplicate | HTTP200. Original id, comment, fit4, recommendation pass and submittedAt2026-10-20T10:00:00+07:00 retained; comment is not Second submission. | Pass: duplicate did not overwrite the first assessment projection. |
| S4 | `& $caseScript S4`; studentA GET `/api/applications/A13` | HTTP403, FORBIDDEN, You may not access this resource. No application data returned. | Pass: other-applicant denial. Assessment authorization and whole-state invariance remain separate automated evidence. |
| S5 | `& $caseScript S5`; real PDF named ../../index.js, declared application/octet-stream | HTTP201 creates A14 for u-studentb, with CV display filename index.js and size695. | Pass for byte-based acceptance; the display name is not the storage path. |
| S5 disk | Get-ChildItem on `$env:LOCALAPPDATA\clubflow-manual-dec07\open-uploads`, sort descending LastWriteTime, select Name/Length/LastWriteTime | `87ceb510-c572-43a1-b32d-a6fda24a47c2.pdf`,695 bytes,12/7/2026 9:50:49 AM; seed-cv.pdf695 also present. | Pass: reported uploaded file uses a server UUID name in the dedicated directory. This directory listing is not an exhaustive proof that no path anywhere else was accessed. |
| S1 route04 | `& $caseScript S1`; q=' OR 1=1 --; sort=name;DROP TABLE applications | Search200, applications:[], totalItems0. Invalid sort400, VALIDATION_ERROR, Query parameters are not supported., fields:{}. | Pass: no extra rows, invalid query rejected. No claim of an indexed sort error. |
| S1 positive control | Executive GET `/api/applications?campaignId=sab-2026` after both negative requests | HTTP200, nonempty applications, page1/pageSize10/totalItems14/totalPages2. | Pass: normal application data remains readable. Raw pasted output retained in manual-s1-positive-output.txt. |

## Important provenance and limits

- Before the corrected runs, R3 got400/windowIds because the upload helper was susceptible to native argument quoting; R2's initial400 was ambiguous. Only the later R2/R3 pair (after the UTF8 field-file fix) is accepted here. R4 initially stopped before its first GET on unsupported SkipHttpErrorCheck; only the later successful R4 sequence is accepted. These were command-helper errors, not product defects, and their history is preserved in the personal log and prior evidence.
- Each of the seven requested rule/flaw IDs has at least one personally invoked and read request. R4 includes a real Submitted-to-Shortlisted transition; R8 includes read-back after the409.
- The previously recorded automated `extended-results.json` on b858f0c separately covers application/assessment denials with snapshots of every public table and SHA256 uploads, HTML refusal and bytes-only S5 positive control, assigned assessment validation/duplicate/read, and route04 injection/sort controls. The unchanged existing X1 probe has20 grouped checks. These are not relabelled as student-run or rerun in this consolidation.
- This closes the X1 checklist as specified by issue101 and Minh's scope clarification; it is not all security testing, every possible input, full C1–C11 or a lecturer's acceptance. No product failure remained among the guided cases.

## Acceptance audit

| Requirement from issue101 / clarification | Evidence | Status |
|---|---|---|
| Integrated main after Applications/Assessments/S4/S5 chain | Prepared b858f0c; chain171–181 already integrated; source-equivalence check against current mainfaa260a | Met |
| At least one request per R2/R3/R4/R8-assessment/S4/S5/S1(04) personally sent/read by Anh | User-reported commands/output above and verbatim personal brief continuation | Met |
| New S5 policy: real PDF + traversal name + octet-stream; non-PDF refused atomically | Manual201 and UUID file listing; separate automated HTML/full-state refusal | Met, provenance separated |
| Assessment functionality and actual ownership, full-state S4 denial checks | Manual201/409/read-back; automated actual-assignment denials with all-public-table/upload snapshots | Met, provenance separated |
| Results, command/status/pass/evidence links recorded in issue | [Consolidation comment7470360139](https://github.com/NguyenTienMinh2510/clubflow/issues/101#issuecomment-7470360139) published before closure | Met |
| Brief/AI log updated, ownership respected | Own append-only records and evidence in PR191; peer review still required for merging documents | Met locally; review remains pending |

No previously recorded preparation receipt is rewritten: its humanCasesExecuted:false describes preparation time. This dated report is the later completion record based on the student's messages.

Issue101 was verified CLOSED with stateReason COMPLETED at2026-12-07T03:00:23Z (10:00:23 UTC+7), after the linked result comment. See closure-receipt.json. This closes the cross-check issue; it does not merge the documentation PR or substitute for Son's review.
