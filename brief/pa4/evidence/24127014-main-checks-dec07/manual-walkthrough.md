# X1 requests for Anh to run and read

Prepared by Codex on 7 December2026. **Not executed by the student yet.** Commands are AI-authored aids, not a Tool:none contribution. Run each request yourself and inspect its returned status/body; keep the observed result, not just the expectation. The automated evidence alongside this file does not replace this work.

Two local APIs were prepared on exact mainb858f0c, with separate synthetic PostgreSQL databases and uploads:

- Open intake: http://127.0.0.1:57180 (DB anh_manual_dec07_open).
- Confirmed schedule: http://127.0.0.1:57194 (DB anh_manual_dec07_confirmed).

Current machine session metadata is `%LOCALAPPDATA%/clubflow-manual-dec07/session.json`; it stores owned PIDs/URLs, no token/secret. If these services have stopped, inspect that metadata before restarting; preparation refuses to reseed an existing database with tables. No shared/demo data is used.

From the repository root in Windows PowerShell5.1 or PowerShell7:

```powershell
$caseScript='./brief/pa4/evidence/24127014-main-checks-dec07/manual-requests.ps1'
& $caseScript R2
& $caseScript R3
& $caseScript R4
& $caseScript R8
& $caseScript S4
& $caseScript S5
& $caseScript S1
```

Run them individually in this order, rather than pasting all seven together. The script logs in via the real API using documented demo accounts, prints the selected request's method/path/status/body, and prints no token. Upload cases use curl.exe. Inspect the script before running; it includes the exact request bodies. If the team requires raw curl for every rule, use the same paths/payloads in curl instead and record those commands.

| Rule | Selected request and expected observation | Student actual status / interpretation |
|---|---|---|
| R2 | studentB PDF upload with one window:400, windowIds error; application must not be created | Pending |
| R3 | studentA Content duplicate:409 naming existing A01 | Pending |
| R4 | Read A01/A02, update A01 note, read both:200; A01 changes, A02 and its note stay the same | Pending |
| R8 assessment | Assigned interviewer reads null200, submits201, duplicate409; existing assessment retained | Pending |
| S4 | studentA GET A13:403, generic ownership denial | Pending |
| S5 | studentB real PDF named ../../index.js, declared octet-stream:201 and server-controlled upload storage; a repeated run is409 because it is now a duplicate | Pending |
| S1 route04 | Injection-shaped search200 empty list; invalid sort400; the table must remain intact | Pending |

R4 here is the note-isolation portion of the rule; the independent automated probe additionally checks a real Submitted→Shortlisted transition on a new same-applicant pair. S4 whole-public-DB/file-hash invariance and the HTML refusal control are automated evidence, not results of these manual requests. Do not label either as student-run until it actually happens. An S5 UUID response alone does not prove disk containment; inspect the dedicated uploads directory and the saved automated snapshot evidence too.

After each case, record the exact command, actual status, a short description of the body and pass/not checked/fail in issue101. Never paste bearer tokens into GitHub. The final manual checklist remains pending until Anh has read and reported the results.

