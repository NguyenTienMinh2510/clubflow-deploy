# AI-LOG.md — PA#2 Responsive Prototype (ChốtĐơn)

## Team and purpose

| Member | Student ID | AI tool(s) |
|---|---|---|
| Phạm Nhựt Anh | 24127014 | To be recorded by Anh |
| Nguyễn Tiến Minh | 24127079 | ChatGPT / Codex (this conversation) |
| Nguyễn Trường Sơn | 24127233 | To be recorded by Sơn |

This log follows the supplied example: an index and numbered entries with **Time, Tool, Asked for, Kept, Changed, Rejected, By hand, Checks, and Commit**. The example's course-specific “Rows run” is adapted to **Checks** for PA#2. Entries below distinguish the assistant's reported checks from checks personally performed by a member. The existing conversation was recorded retrospectively; future entries should be written after each session.

## How to combine without conflicts

1. Each person keeps a separate working log (for example `AI-LOG-24127014.md`, `AI-LOG-24127079.md`, and `AI-LOG-24127233.md`). Add new entries under the relevant phase, using IDs such as `P2-24127079-01`; do not edit another person's log.
2. Assign one coordinator to collect the entries into this combined document, preserving each person's words, IDs, checks, and evidence. Record group decisions only after the team actually makes them; include date and evidence. Group decisions are not automatically AI decisions.
3. Before submission, put the verified combined version in the required root `AI-LOG.md`. The PA#1 log is preserved at `docs/pa1/AI-LOG.md`; the completed PA#2 log goes at the repository root. Do not invent dates, checks, commits, rejected suggestions, or decisions. Write “None, because …” when confirmed; use “Not yet recorded” when unknown.

## Index

| Phase | Scope | Entries | Status |
|---|---|---|---|
| 1 | Requirements, PA#1 review, meeting preparation and team planning | P1-24127079-01 to 03 | In progress |
| 2 | Rules, brief, repository setup and shared design decisions | P2-24127079-01 | Draft setup; team review pending |
| 3 | Implement the three static pages and navigation | None recorded | Not started / not recorded |
| 4 | Responsive layout, accessibility and HTML validation | None recorded | Not started / not recorded |
| 5 | Integration, cross-checks and evidence | None recorded | Not started / not recorded |
| 6 | Self-assessment, final review and submission | None recorded | Not started / not recorded |

---

## Phase 1 — Requirements, PA#1 review and team preparation

### P1-24127079-01 · Requirements and meeting preparation

**Date / Time:** Not available in the visible conversation; message sequence 1–2 (initial request and assistant response), then 3–4 (follow-up and expanded response).
**Tool:** ChatGPT / Codex (assistant; exact model and version not established).
**Asked for:** Explain the PA#2 assignment and prepare a Markdown meeting plan for a three-person team. Minh later requested a more detailed overview, rubric explanation, preparation tasks for each member, meeting decisions, and submission closure, understandable to the other members.
**Kept:** The assistant created and expanded `PA2-meeting-prep.md`, including a proposed three-screen seller flow, individual preparation, meeting agenda, and submission checklist. Whether the team accepted the proposals has not been recorded.
**Changed:** The initial meeting plan was expanded after Minh requested more detail and a document suitable for the entire team.
**Rejected:** Not recorded; no explicit rejection is visible in the conversation.
**By hand:** Minh supplied the assignment text and rubric path, gave feedback on the first plan, and requested a team-readable version. No independent review of every rubric claim is recorded.
**Checks:** The assistant reported reading the rubric PDF and inspecting the PA#1 proposal and wireframe folder. Independent verification by Minh is not recorded. Compare the checklist with the original rubric before relying on it.
**Commit:** None recorded.

### P1-24127079-02 · Flow diagram

**Date / Time:** Not available in the visible conversation; message sequence 5–6 (diagram request and assistant response).
**Tool:** ChatGPT / Codex and a headless browser.
**Asked for:** Convert Minh's supplied three-page flow diagram into an image, including the forward and return paths.
**Kept:** The assistant created `pa2-flow.png` showing the proposed navigation between `index.html`, `orders.html`, and `summary.html`.
**Changed:** The text diagram was replaced by an image in the Markdown meeting document during the later document conversion.
**Rejected:** Not recorded; no explicit rejection is visible.
**By hand:** Minh supplied the original flow diagram. No independent image check by Minh is recorded.
**Checks:** The assistant reported rendering the PNG and opening it to check Vietnamese text. This diagram is a proposal, not evidence of working business functionality.
**Commit:** None recorded.

### P1-24127079-03 · Word document for sharing

**Date / Time:** Not available in the visible conversation; message sequence 7–8 (DOCX request and assistant response).
**Tool:** ChatGPT / Codex; `docx` and `marked` installed in a temporary directory; Microsoft Word.
**Asked for:** Create a `.docx` for Google Docs with the flow image placed in the right location; Minh also asked whether Google Docs accepts Markdown.
**Kept:** The assistant generated `PA2-meeting-prep.docx` with the diagram in section 1.2 and updated the Markdown source to reference the image.
**Changed:** The diagram in the Markdown source was replaced with the PNG.
**Rejected:** Not recorded; no explicit rejection is visible.
**By hand:** Minh requested the conversion and image placement. No upload or document inspection by Minh is recorded.
**Checks:** The assistant reported opening the DOCX in Word, exporting it to PDF, and inspecting selected pages; it reported 17 pages. Google Docs import and formatting were not checked, and the assistant did not verify Markdown support.
**Commit:** None recorded.

### Other members' entries

- Anh: Not yet recorded.
- Sơn: Not yet recorded.

### Group decisions

Not yet recorded. Record the actual decision, date, participants, reason, and evidence (meeting notes or relevant commit). The proposed screen assignments and navigation above are not confirmed decisions.

---

## Phase 2 — Rules, brief, repository and shared design

**Scope:** Record AI use concerning the rules file, `brief.md`, repository setup, shared visual conventions, and any decisions about layouts or tooling. Log actual work only.

- Anh: Not yet recorded.
- Minh: Not yet recorded.
- Sơn: Not yet recorded.

**Group decisions:** Not yet recorded.

---

### P2-24127079-01 · Phase 2 setup

**Date / Time:** 2026-10-30, around 08:36 local (+07:00); exact session start and end not recorded.
**Tool:** Codex assistant; exact model/version not recorded.
**Asked for:** Set up Phase 2 for the three-member PA#1 proposal, using supplied AI log, brief and self-assessment examples.
**Kept:** Assistant prepared `CLAUDE.md`, `brief.md`, `PROTOTYPE.md`, `TEAM-SETUP-PA2.md`, `PA2-SELF_ASSESSMENT_REPORT.md`, individual-log templates and evidence directories, and copied the three existing PA#1 images to `docs/pa1/`. These are drafts until the team reviews them.
**Changed:** Not yet recorded; no user review of this setup is visible at the time of writing.
**Rejected:** Not yet recorded; no user rejection is visible at the time of writing.
**By hand:** Minh supplied the three example files and requested a setup appropriate to the current three-person proposal. No independent validation is recorded yet.
**Checks:** The assistant extracted and read the PA#2 rubric, inspected the PA#1 proposal and screen image paths, and checked `git status`; Git reported that this folder is not a repository. These are assistant checks, not tests performed by Minh. No prototype browser or W3C checks have been performed.
**Commit:** None; no `.git` exists in this folder.

---

## Phase 3 — Three pages and navigation

**Scope:** Record separate sessions for implementing each page, shared CSS, content, and relative links. Include what was accepted or corrected and which files or commits provide evidence.

- Anh: Not yet recorded.
- Minh: Not yet recorded.
- Sơn: Not yet recorded.

**Group decisions:** Not yet recorded.

---

## Phase 4 — Responsive layout, semantic HTML and validation

**Scope:** Record AI assistance and actual human checks for 360, 768, and 1280 px, JavaScript disabled, overflow, semantic HTML, and W3C validation. Distinguish each viewport and page actually checked from those still pending.

- Anh: Not yet recorded.
- Minh: Not yet recorded.
- Sơn: Not yet recorded.

**Group decisions:** Not yet recorded.

---

## Phase 5 — Integration, cross-checks and evidence

**Scope:** Record integration, cross-review, navigation checks, screenshots, and check results. Identify who performed each check and where evidence is stored.

- Anh: Not yet recorded.
- Minh: Not yet recorded.
- Sơn: Not yet recorded.

**Group decisions:** Not yet recorded.

---

## Phase 6 — Self-assessment and hand-in

**Scope:** Record assistance with `PROTOTYPE.md`, `SELF_ASSESSMENT_REPORT.md`, the final evidence review, Git history and ZIP. Record actual self-assessment and submission results only when confirmed.

- Anh: Not yet recorded.
- Minh: Not yet recorded.
- Sơn: Not yet recorded.

**Group decisions:** Not yet recorded.

---

## Template for each new entry

### P<phase>-<student ID>-<sequence> · <task>

**Date / Time:** <local date and start–end time; use “not recorded” if unknown>
**Tool:** <actual assistant, model/version if known, and role>
**Asked for:** <specific request or prompt>
**Kept:** <what was actually retained and where>
**Changed:** <what was corrected, why, and the check that exposed it; or “None, because …” if confirmed>
**Rejected:** <what was not used and why; or “None, because …” if confirmed>
**By hand:** <what the member personally decided, wrote, reviewed, or checked>
**Checks:** <who ran what, result, and evidence path; state explicitly if none or not yet recorded>
**Commit:** <hash and message, or none / not yet recorded>

### Group decision template

**Date / participants:** <actual date and members present>
**Decision:** <what the team agreed>
**Reason:** <why>
**Evidence:** <meeting notes, file, or commit>
**Follow-up / owner:** <action and responsible member, if applicable>


