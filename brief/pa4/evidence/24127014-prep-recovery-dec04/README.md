# Historical preparation recovery — 4 December 2026

This is a replacement for PR #130, not a rewritten history or a new preparation run. Its source is the unchanged published head `00c54f330b0e65369b72fbd24027cd4b4ab99620` from 1–3 December. The old branch and its pending merge worktree remain untouched.

## Why a replacement

The original PR has add/add personal-log conflicts. Its resolved historical merge also stages an existing line from Minh's log that the current pre-commit hook refuses as a DB-URL example. The user retained Anh-only scope, so neither Minh's log nor the hook was edited or bypassed.

A read-only comparison proves all two original AI-log entries and the original prompt already exist, verbatim at entry level, on current main. The ten owned preparation/evidence files were still absent. Starting a new branch from main adds only those ten original files plus this dated recovery record and append-only personal records. It does not reintroduce unrelated historical shared-log changes. The normal hook remains enabled and must pass for this commit.

## Preservation checks

`manifest.json` lists the original head, base main head, each copied path, its original Git blob ID and byte count, and the entry-containment result for the two existing personal record files. Each copied file was written from its original Git blob and compared byte for byte. After staging, its Git blob ID is checked again against the original.

Original dates, proposals, missing-evidence disclosures and historical mock outputs are preserved, including statements that were true in that preparation checkpoint but are superseded by later implementation. These are explicitly archival records, not current acceptance claims. No contract/mock/checker/server/client/schema/existing-test file changed. No historical check, CI run, human contribution or new backend result was fabricated.

## Review and closure

The replacement requires a fresh review by Son before merging. PR #130 may be closed as superseded with a link to the replacement; it is not described as merged or already accepted on main. The original PR and commits remain available for provenance. Issues #58/#93 are already closed; this archive adds their missing original artifact, not a second claim of completing them today.
