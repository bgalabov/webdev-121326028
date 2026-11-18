# Agent log

One entry per agent session, newest at the bottom. Be honest: what went wrong is the useful part.

<!-- Copy this block for each session:

## YYYY-MM-DD · <short title>
- Goal:
- Delegated:
- Checkpoints:
- Went wrong:
- Changed by hand:

-->

## 2026-11-18 · Slice 1 database, sign-in and group list
- Goal:
  Built the Slice 1 database foundation, local sign-in flow, and signed-in study group list.
- Delegated:
  None.
- Checkpoints:
  Database: courses, users, study groups, and memberships migrated and seeded.
  Sign-in: AC-1 redirects and credential verification implemented and tested.
  Group list: AC-5 and AC-6 list and database-deletion behavior implemented and tested.
- Went wrong:
  A database migration entry-point path reference briefly failed; it was corrected before rerunning tests.
- Changed by hand:
  None.
