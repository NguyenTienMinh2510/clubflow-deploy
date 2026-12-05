# X2 cross-check evidence (#113), 2026-12-05

All files here were produced by an AI assistant (Claude Code), not by hand.

- `x2.mjs`: real-HTTP runner (`node x2.mjs <server dir> <db url> <out.json>`, throwaway database).
- `main-0d00fd5.json`: run on `main` (76 PASS, 5 FAIL, 3 N/A).
- `candidate-2d85b49.json`: supplementary run on the unmerged stack (79 PASS, 5 FAIL).
- `probe-nul-byte.mjs`: NUL-byte probe of routes 04/06. Its four "submit" cases are invalid (repeated `windowIds` parts make every case answer 400); ignore them.
- `GUIDE.md` with `env.sh`, `setup.sh`, `server.sh`, `manual.sh`, `short.cjs`: isolated manual cross-check for Son.
