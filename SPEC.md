# Study groups

<!-- Exercise 2. Write the non-goals first. Every acceptance criterion must be checkable in under a minute.
     Keep these headings exactly as they are: the self-checks look for them by name.
     The full target is on the course site under Resources → The course project. -->

## Project option

Study groups.
<!-- One line: lab booking, study groups, club events, or the own project the lecturer approved. -->

## Goals
- A Student signs in, sees his groups and upcoming sessions for each study group.
- A Student signs in and is able to search and join open study groups of a particular Course.
- A Student signs in and is able to invite another student to join a group in which the former student is member.
- A Student signs in and is able to create a new study group (public or private) for particular Course and invite other students.
- Students can join public groups directly.
- Students can submit a request to join a private group.
- Student, who is the owner of a particular Study group can review and accept or reject requests for joining his group.
- When student attempts to join a private group, an aprooval by group owner is necessary. 1
- Administrator signs in and is able to view and create Courses.
- A Student that owns a study group is able to schedule a study session.
- The Students that are members of the study group receive an email notification with the particular date, time and location, once a study session was scheduled.


## Non-goals
- No mobile app: one web UI that also works on a phone screen.
- No push notifications: members get email notifications for upcoming sessions of their groups.
- No built-in video calls; groups meet either in person, or the organiser provides a link to online meeting platform for a particular session.
- No course materials, assignment submission: students participating in group can submit notes and photos.
- No automatic group assignment: students find and join groups themselves or other students participaiting in groups invite them.
- No payments or paid memberships.
- No integration with location services to set the location of the study session.
- No group chats or direct messaging in app.

## Constraints
- Node with Express, SQLite, Astro and Tailwind CSS in the UI.
- Passwords are stored only as a hash, never as readable text.

## The model feature
<!-- Which model, which modality, and what it does for a user.
     Name three things or the check fails: the input it receives, the output it produces,
     and what happens when the model is slow, rate-limited or wrong. -->
- Model: Gemini Flash 3.8, text, called from `/services/note_summarizer.js`
- Input: the name of the study group, the study topic, a date and the notes from the study session
- Output: A text, that summarizes the notes written that students had wrote within the session, a form where the study group owner can edit. AI generated badge on the form.
- When it fails: no key, a timeout or a 429 all leave the form empty with a note saying to
  type it in. Nothing is ever saved without the study group owner pressing save. When the model is wrong or hallucinates: user can: either trigger re-generation or manually edit/delete the text.

## Auth
<!-- Local sign-in plus at least one provider. Say how an account signing in both ways stays one account. -->
- Local: e-mail and password, stored as a bcrypt hash.
- Provider: Sign in with Google, the authorization-code flow, on the server.
- Linking: matched on Google's account id. An address Google has not marked as verified is
  never linked to an existing account. User must verify Google email first or use local login instead. When user first signs in with Google, he sets a local password as well.

## MCP tools
<!-- At least three tools your own MCP server exposes over this project's data.
     Each tool calls the same service functions the HTTP API calls, so the same rules apply.
     A description shorter than 20 characters is not a description. -->
| Tool | What it does | Who may call it |
| --- | --- | --- |
| `upcoming_sessions` | Lists the future sessions of the study groups the signed-in member has joined in. | the token's owner |
| `summarise_notes` | Generates summary notes based on the notes posted during a study session when the study group owner asked | the token's owner |
| `schedule_session` | Study group owner schedules a study session for his group. He provides study topic, date, time and location where the study session will take place | the token's owner |
## UI
<!-- Stack, and the three or more screens. The graded checklist lives in docs/UI.md. -->
Astro with Tailwind CSS. Five screens: sign in, the list of study groups with `Join` or `Request to Join` button for each, group details that lists group members, past and future study sessions, study session details that lists notes for study session and a summary, written by owner, My Groups which lists groups student owns and has joined in.
The checklist is in `docs/UI.md`.

## Architecture
<!-- Exercise 3. One request traced through every layer, naming the file for each one,
     plus one place where your own code does not match this layering. -->

## Acceptance criteria
<!-- Every criterion carries an id. A test proves it by naming that id in its title, for example
     test('AC-3 a booking that overlaps another is refused with 409', ...).
     Say who acts, what they see, and what must be true in the database. -->
- [AC-2] A signed-in member who opens `/groups` can see list of study groups, each with it's name, description, owner name, member count, capacity, `Join` button for public groups, `Request to Join` button for private groups and a sign out button.
- [AC-3] A signed-in member opens `/my-groups` can see the study groups which he owns, the ones he is member of and future study sessions for all of them.
- [AC-4] A signed-in member opens `/groups/{id}` without being member of the particular study group with that `{id}`, is refused with 403.
- [AC-7] A student opens `/my-groups`, leaves a group he is member of and the database row that maps his account to the study group is removed. The group no longer appears in `/my-groups`.
- [AC-8] Signing in with Google using an address that already has a password account signs into that account: no second row appears in `users`.
- [AC-9] A student opens `/groups` and clicks the `Join` button on a public group makes him a member of the particular group.
- [AC-10] A student opens `/groups` and clicks the `Request to Join` button on a private group. Then he has to enter a message, asking the group owner to accept his request.
- [AC-11] A student opens `/groups` and the buttons `Join` and `Request to Join` are inactive and have labeles `You are already a member of this group` for the groups he is already member of.
- [AC-12] A student opens `/my-groups` and there he sees two lists - groups that he owns and group he is member of. Each group title has a link to `/groups/{id}`, which shows Group Details screen: List of members and list of past and upcoming study sessions.
- [AC-13] A student opens `/groups/{id}` screen and sees `Leave Group` button in case he is a member of the study group, but not owner. Clicking on the `Leave Group` button removes the student membership from the group, after a confirmation.
- [AC-14] A student opens `/group/{id}` of a study group he owns can see a list of requests to join the group, in case the study group is private.

### Slice 1: sign-in and the study group list
- [AC-1] A visitor who opens `/groups`, `/groups/{id}` or `/my-groups` without signing in lands on `/login` instead.
- [AC-5] After signing with a seeded account, `/groups` shows the four seeded study groups, each with it's name, description, owner name, member count and capacity.
- [AC-6] Deleting one study group row in the database and reloading `/groups` removes that group from the screen.


## Traceability
<!-- Filled in from Exercise 3 onward: each AC id, and the test that names it. -->
| Criterion | Test |
| --- | --- |
| AC-1 | `test("AC-1 ...` in `test/auth.test.js` |
| AC-5 | `test("AC-5 ...` in `test/groups.test.js` |
| AC-6 | `test("AC-6 ...` in `test/groups.test.js` |

## Spec vs result
- Passed: sign-in, the redirect to `/login` when accessing `/groups`, `/groups/{id}` and `/my-groups`.
- Missed: had implemented also a sign-out;
- Changed: the second criterion now says a signed in member sees also "a sign out button"

