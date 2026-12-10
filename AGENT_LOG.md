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

## 2026-12-10 · Exercise 3 plan
Goal: a written plan for the joining a group, leaving a group and listing my groups.
Autonomy: the agent works alone within one step of the plan; I read the diff before every commit
Checkpoints: plan review before any code, npm test green before each commit, a permission prompt for everything in "Always ask before"
Changed in review: None

Slice 2 Implementation Plan
Scope and assumptions
Add the public/private flag needed by AC-3.
Private-group button rendering is in scope. Submitting a private join request and owner approval is not covered by AC-2–17 and should remain a later slice unless review changes that scope.
Files
Create migrations/005_add_study_group_private.sql
Change src/data/groups.data.js
Change src/services/groups.service.js
Change src/routes/groups.routes.js
Change src/app.js
Change src/data/seed.js
Change test/groups.test.js
Update SPEC.md traceability table only after tests exist.
No MCP tools or authentication-rule changes.
Migration
005_add_study_group_private.sql
Add is_private INTEGER NOT NULL DEFAULT 0 to study_groups.
Update seed data so at least one group is private and the remaining groups are public.
Endpoints
Method	Path	Normal/redirect status	Error statuses
GET	/groups	200; 302 to /login when signed out	500 unexpected error
GET	/my-groups	200; 302 to /login when signed out	500 unexpected error
GET	/groups/:id	200 for member or owner	302 signed out; 403 not member/owner; 404 missing group; 500 unexpected error
POST	/groups/:id/join	303 to /groups after successful public join	302 signed out; 404 missing group; 409 full, already member, or owner; 500 unexpected error
POST	/groups/:id/leave	303 to /my-groups after successful leave	302 signed out; 404 missing group; 409 owner; 500 unexpected error
Service and authorization
getStudyGroups(userId) lists groups with owner, counts, capacity, public/private state, and membership state.
joinGroup(groupId, userId) checks existence, ownership, existing membership, and capacity before inserting a membership.
leaveGroup(groupId, userId) checks existence and ownership before deleting the user/group membership.
getMyGroups(userId) lists owned and joined groups.
getGroupDetails(groupId, userId) checks existence, then ownership or membership.
Authentication is enforced by the existing requireSignIn middleware.
Group details additionally require membership or ownership.
UI states
/groups: loading/empty/list states; public groups show Join; private groups show Request to Join.
/my-groups: owned and joined groups, /groups/:id links, and Leave Group only for non-owned memberships.
/groups/:id: details for authorized users; readable 403, 404, and server-error states.
Leave/join actions show success through redirects and rendered membership state.
Tests
All tests belong in test/groups.test.js, with titles containing the AC id:

AC-2 ...
AC-3 ...
AC-4 ...
AC-7 ...
AC-9 ...
AC-10 ...
AC-11 ...
AC-12 ...
AC-13 ...
AC-14 ...
AC-15 ...
AC-16 ...
AC-17 ...
Existing AC-1, AC-5, AC-6 tests remain evidence and must continue passing.

Commit-sized steps
Add the private-field migration and seed/test fixtures; run migration-focused tests and commit.
Add data-layer queries and join/leave/get-my-groups methods; run focused data tests and commit.
Add service business rules and 403/404/409 behavior; run AC-4, AC-7, AC-9–AC-13 service tests and commit.
Add route handlers and HTML states for /groups, /my-groups, join, leave, and details; run UI/status tests and commit.
Complete AC traceability, run npm test, and commit.