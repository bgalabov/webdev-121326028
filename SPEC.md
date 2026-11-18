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
- A Student signs in and is able to create a new study group for particular Course and invite other students.
- Administrator signs in and is able to view and create Courses. 
- A Student that owns a study group is able to schedule a study session. 
- The Students that are members of the study group receive an email notification when a study session was scheduled. 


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
- Node with Express, PostgreSQL, plain HTML and JavaScript in the UI.
- Passwords are stored only as a hash, never as readable text.

## The model feature
<!-- Which model, which modality, and what it does for a user.
     Name three things or the check fails: the input it receives, the output it produces,
     and what happens when the model is slow, rate-limited or wrong. -->
- Model: Copilot Fusion, called from `/services/note_summarizer.js`
- Input: the name of the study group, the study topic 
- Output: A text, that summarizes the notes written that students had wrote within the session, a form where the study group owner can edit. 
- When it fails: no key, a timeout or a 429 all leave the form empty with a note saying to
  type it in. Nothing is ever saved without the study group owner pressing save. 

## Auth
<!-- Local sign-in plus at least one provider. Say how an account signing in both ways stays one account. -->
- Local: e-mail and password, stored as a bcrypt hash.
- Provider: Sign in with Google, the authorization-code flow, on the server.
- Linking: matched on Google's account id. An address Google has not marked as verified is
  never linked to an existing account.

## MCP tools
<!-- At least three tools your own MCP server exposes over this project's data.
     Each tool calls the same service functions the HTTP API calls, so the same rules apply.
     A description shorter than 20 characters is not a description. -->
| Tool | What it does | Who may call it |
| --- | --- | --- |
| `upcoming_sessions` | Lists upcoming study sessions of the study groups the user has joined in | the token's owner |
| `summarise_notes` | Creates a text summary, based on the notes within the particular study session | the token's owner |
| `schedule_session` | The study group owner provides study topic, date, time and location where the study session will take place | 
## UI
<!-- Stack, and the three or more screens. The graded checklist lives in docs/UI.md. -->
Astro with plain CSS. Three screens: sign in, the list of study groups, one group with
its Request to join button. The checklist is in `docs/UI.md`.

## Architecture
<!-- Exercise 3. One request traced through every layer, naming the file for each one,
     plus one place where your own code does not match this layering. -->

## Acceptance criteria
<!-- Every criterion carries an id. A test proves it by naming that id in its title, for example
     test('AC-3 a booking that overlaps another is refused with 409', ...).
     Say who acts, what they see, and what must be true in the database. -->
- [AC-2] A signed-in member who opens `/groups` can see list of study groups, each with it's name, description, owner name, member count and capacity. 
- [AC-3] A signed-in member opens `/my-groups` can see the study groups which he owns, the ones he is member of and future study sessions for all of them. 
- [AC-4] A signed-in member opens `/group/{id}` without being member of the particular study group with that `{id}`, is refused with 403. 
- [AC-7] A student opens `/my-groups`, leaves a group he is member of and the database row that maps his account to the study group is removed. The group no longer appears in `/my-groups`.
- [AC-8] Signing in with Google using an address that already has a password account signs into that account: no second row appears in `users`.

### Slice 1: sign-in and the study group list
- [AC-1] A visitor who opens `/groups`, `/group/{id}` or `/my-groups` without signing in lands on `/login` instead. 
- [AC-5] After signing with a seeded account, `/groups` shows the four seeded study groups, each with it's name, description, owner name, member count and capacity. 
- [AC-6] Deleting one study group row in the database and reloading `/groups` removes that group from the screen.  


## Traceability
<!-- Filled in from Exercise 3 onward: each AC id, and the test that names it. -->
| Criterion | Test |
| --- | --- |
| AC-1 |  |

## Spec vs result
<!-- After the agent builds the slice: which criteria passed, which it missed or reinterpreted, and what you changed in this spec because of it. -->
