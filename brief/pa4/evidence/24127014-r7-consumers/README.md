# R7 caller integration — 3 December 2026

Contract-first 06e6792, tests 8d0f71a, implementation 3aa9247. Dependencies: #140/#141 and reviewed #139 at 833f52b (including corrected #138).

Two real-HTTP tests initially fail because existing local guards return the older campaign-specific message. This is a shared-interface red baseline, not a claim that the earlier code had no confirmation lock. The unchanged tests now pass with the shared assertNotConfirmed helper. Full suite: 53/53, zero skips; format/lint pass.

Tests exercise valid Preview/Publish/Draft/Setup/Close controls, legal Submitted->Rejected fixture transitions for A12/A13, real Generate and Confirm, then every campaign/setup mutation, including incomplete JSON objects. All return the shared 409 and leave public/draft/setup/schedule data unchanged. A second test observes the database lock queue: actual Confirm waits first, setup write waits second, and the write is refused after Confirm commits. No alternate app, stub response or weaker assertion.

Campaign/setup transactions retain their exclusive schedule lock before calling assertNotConfirmed; no concurrent SHARE->UPDATE upgrade is introduced. All guards and writes use the same transaction. The helper comes from Minh's reviewed dependency; its source is not edited.

Fresh strict 02 remains 26/32 and fresh strict 03 remains 24/32: only the previously acknowledged shared defaults/body-error conventions differ. These checks are not described as full acceptance. This PR must follow its prerequisite branches and review, without merging the old red test head alone.
