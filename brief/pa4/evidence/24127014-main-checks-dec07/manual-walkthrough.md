# X1 requests for Anh to run and read

Prepared by Codex on 7 December2026. At preparation time the student had not executed the cases. **Completion update:** Anh subsequently ran and reported the seven rule/flaw checks and the screening/assessment positive controls; see [manual-results.md](manual-results.md) for actual outputs, scope and acceptance audit. Commands are AI-authored aids, not a Tool:none contribution. The automated evidence alongside this file remains separate from the student's reported work.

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
| R2 | studentB PDF upload with one window:400, windowIds error | Reported400; pass for the refusal response. State invariance is automated evidence. |
| R3 | studentA Content duplicate:409 naming existing A01 | Reported409/CONFLICT(A01); pass. |
| R4 | Read A01/A02, update A01 note, read both:200; A01 changes, A02 stays the same | Reported five200 responses; pass. Additional A14 screening200 leaves A13 unchanged=True. |
| R8 assessment | Assigned interviewer reads null200, submits201, duplicate409; existing assessment retained | Reported200/201/409 and later200 read-back retaining original fields; pass. |
| S4 | studentA GET A13:403, generic ownership denial | Reported403/FORBIDDEN; pass for this ownership case. |
| S5 | studentB real PDF named ../../index.js, declared octet-stream:201, stored under a server name | Reported201/A14 and UUID87ceb510-c572-43a1-b32d-a6fda24a47c2.pdf/695 bytes in open-uploads; pass for this case. |
| S1 route04 | Injection-shaped search200 empty list; invalid sort400; normal query still works | Reported200/empty,400/fields{}, then200/totalItems14; pass for these cases. |

The R4 script itself is the note-isolation portion; Anh additionally reported a real Submitted→Shortlisted transition on A14 with A13 unchanged. S4 whole-public-DB/file-hash invariance and the HTML refusal control are automated evidence, not results of these manual requests. An S5 UUID response alone does not prove disk containment; Anh's later directory listing confirms the UUID file in the dedicated folder, within the limits stated in the completion report.

Record exact commands, actual statuses, body observations and evidence links in issue101 before closure. Never paste bearer tokens into GitHub. The dated completion report supersedes the earlier pending checklist; earlier failed command attempts remain in the personal log.
