const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const bcrypt = require("bcrypt");

const { openDatabase, migrate } = require("../src/data/database");
const {
  getStudyGroups,
  getMyGroups,
  getGroupDetails,
  joinGroup,
  leaveGroup,
} = require("../src/services/groups.service");
const { createApp } = require("../src/app");

function prepareDatabase(databasePath) {
  process.env.DATABASE_PATH = databasePath;
  const database = openDatabase();
  migrate(database);
  database.prepare(`
    INSERT INTO users (id, email, password_hash, name)
    VALUES (?, ?, ?, ?)
  `).run(1, "student@example.com", bcrypt.hashSync("student123", 12), "Seed Student");
  database.close();
}

test("AC-5 signed-in member can see four seeded study groups", async (t) => {
  const databasePath = path.join(process.cwd(), "groups-test.tmp");
  fs.rmSync(databasePath, { force: true });
  prepareDatabase(databasePath);

  t.after(() => {
    delete process.env.DATABASE_PATH;
    fs.rmSync(databasePath, { force: true });
  });

  const database = openDatabase();
  const insertCourse = database.prepare(`
    INSERT INTO courses (id, course_name, description) VALUES (?, ?, ?)
  `);
  for (const [id, name] of [
    [1, "Web Development"],
    [2, "Algorithms"],
  ]) {
    insertCourse.run(id, name, `${name} description`);
  }

  const insertGroup = database.prepare(`
    INSERT INTO study_groups
      (id, name, description, course_id, owner_id, capacity)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const insertMember = database.prepare(`
    INSERT INTO study_group_members (study_group_id, user_id) VALUES (?, ?)
  `);
  for (let id = 1; id <= 4; id += 1) {
    insertGroup.run(id, `Group ${id}`, `Description ${id}`, id <= 2 ? 1 : 2, 1, 6);
    insertMember.run(id, 1);
  }
  database.close();

  const groups = getStudyGroups();
  assert.equal(groups.length, 4);
  assert.ok(groups.every((group) =>
    group.name && group.description && group.owner_name && group.member_count === 1 && group.capacity,
  ));

  const app = createApp();
  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => server.close());
  const { port } = server.address();

  const login = await fetch(`http://127.0.0.1:${port}/login`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: "email=student%40example.com&password=student123",
    redirect: "manual",
  });
  const cookie = login.headers.get("set-cookie").split(";")[0];
  assert.equal(login.headers.get("location"), "/groups");

  const page = await fetch(`http://127.0.0.1:${port}/groups`, {
    headers: { cookie },
  });
  const html = await page.text();
  assert.equal(page.status, 200);
  for (let id = 1; id <= 4; id += 1) {
    assert.match(html, new RegExp(`Group ${id}`));
  }
});

test("AC-2 signed-in member sees groups with their details", async (t) => {
  const databasePath = path.join(process.cwd(), "groups-list-details-test.tmp");
  fs.rmSync(databasePath, { force: true });
  prepareDatabase(databasePath);

  t.after(() => {
    delete process.env.DATABASE_PATH;
    fs.rmSync(databasePath, { force: true });
  });

  const database = openDatabase();
  database.prepare(`
    INSERT INTO courses (id, course_name, description)
    VALUES (1, 'Web Development', 'Course description')
  `).run();
  database.prepare(`
    INSERT INTO study_groups
      (id, name, description, course_id, owner_id, capacity)
    VALUES (1, 'Frontend Study Group', 'Practice frontend skills', 1, 1, 6)
  `).run();
  database.prepare(`
    INSERT INTO study_group_members (study_group_id, user_id)
    VALUES (1, 1)
  `).run();
  database.close();

  const app = createApp();
  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => server.close());
  const { port } = server.address();
  const login = await fetch(`http://127.0.0.1:${port}/login`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: "email=student%40example.com&password=student123",
    redirect: "manual",
  });
  const cookie = login.headers.get("set-cookie").split(";")[0];

  const response = await fetch(`http://127.0.0.1:${port}/groups`, {
    headers: { cookie },
  });
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /Frontend Study Group/);
  assert.match(html, /Practice frontend skills/);
  assert.match(html, /Owner: Seed Student/);
  assert.match(html, /1 \/ 6 members/);
});

test("AC-3 public groups show Join and private groups show Request to Join", async (t) => {
  const databasePath = path.join(process.cwd(), "group-join-buttons-test.tmp");
  fs.rmSync(databasePath, { force: true });
  prepareDatabase(databasePath);

  t.after(() => {
    delete process.env.DATABASE_PATH;
    fs.rmSync(databasePath, { force: true });
  });

  const database = openDatabase();
  database.prepare(`
    INSERT INTO courses (id, course_name, description)
    VALUES (1, 'Web Development', 'Course description')
  `).run();
  database.prepare(`
    INSERT INTO study_groups
      (id, name, description, course_id, owner_id, capacity, is_private)
    VALUES
      (1, 'Public Group', 'Open to all students', 1, 1, 5, 0),
      (2, 'Private Group', 'Approval required', 1, 1, 5, 1)
  `).run();
  database.close();

  const app = createApp();
  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => server.close());
  const { port } = server.address();
  const login = await fetch(`http://127.0.0.1:${port}/login`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: "email=student%40example.com&password=student123",
    redirect: "manual",
  });
  const cookie = login.headers.get("set-cookie").split(";")[0];

  const response = await fetch(`http://127.0.0.1:${port}/groups`, {
    headers: { cookie },
  });
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /action="\/groups\/1\/join"[^>]*>[\s\S]*?<button[^>]*>Join<\/button>/);
  assert.match(html, /<h2>Private Group<\/h2>[\s\S]*?<button[^>]*>Request to Join<\/button>/);
  assert.doesNotMatch(html, /action="\/groups\/2\/join"/);
});

test("AC-3 direct joining a private group is refused", async (t) => {
  const databasePath = path.join(process.cwd(), "private-group-join-test.tmp");
  fs.rmSync(databasePath, { force: true });
  prepareDatabase(databasePath);

  t.after(() => {
    delete process.env.DATABASE_PATH;
    fs.rmSync(databasePath, { force: true });
  });

  const database = openDatabase();
  database.prepare(`
    INSERT INTO users (id, email, password_hash, name)
    VALUES (2, 'student-two@example.com', ?, 'Student Two')
  `).run(bcrypt.hashSync("student234", 12));
  database.prepare(`
    INSERT INTO courses (id, course_name, description)
    VALUES (1, 'Web Development', 'Course description')
  `).run();
  database.prepare(`
    INSERT INTO study_groups
      (id, name, description, course_id, owner_id, capacity, is_private)
    VALUES (1, 'Private Group', 'Approval required', 1, 1, 5, 1)
  `).run();
  database.close();

  const app = createApp();
  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => server.close());
  const { port } = server.address();
  const login = await fetch(`http://127.0.0.1:${port}/login`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: "email=student-two%40example.com&password=student234",
    redirect: "manual",
  });
  const cookie = login.headers.get("set-cookie").split(";")[0];

  const response = await fetch(`http://127.0.0.1:${port}/groups/1/join`, {
    method: "POST",
    headers: { cookie },
    redirect: "manual",
  });
  assert.equal(response.status, 409);

  const verifyDatabase = openDatabase();
  const membership = verifyDatabase.prepare(`
    SELECT 1 FROM study_group_members
    WHERE study_group_id = 1 AND user_id = 2
  `).get();
  verifyDatabase.close();
  assert.equal(membership, undefined);
});

test("AC-3 joining a public group adds membership and returns to the group list", async (t) => {
  const databasePath = path.join(process.cwd(), "public-group-join-test.tmp");
  fs.rmSync(databasePath, { force: true });
  prepareDatabase(databasePath);

  t.after(() => {
    delete process.env.DATABASE_PATH;
    fs.rmSync(databasePath, { force: true });
  });

  const database = openDatabase();
  database.prepare(`
    INSERT INTO users (id, email, password_hash, name)
    VALUES (2, 'student-two@example.com', ?, 'Student Two')
  `).run(bcrypt.hashSync("student234", 12));
  database.prepare(`
    INSERT INTO courses (id, course_name, description)
    VALUES (1, 'Web Development', 'Course description')
  `).run();
  database.prepare(`
    INSERT INTO study_groups
      (id, name, description, course_id, owner_id, capacity, is_private)
    VALUES (1, 'Public Group', 'Open to students', 1, 1, 5, 0)
  `).run();
  database.close();

  const app = createApp();
  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => server.close());
  const { port } = server.address();
  const login = await fetch(`http://127.0.0.1:${port}/login`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: "email=student-two%40example.com&password=student234",
    redirect: "manual",
  });
  const cookie = login.headers.get("set-cookie").split(";")[0];

  const response = await fetch(`http://127.0.0.1:${port}/groups/1/join`, {
    method: "POST",
    headers: { cookie },
    redirect: "manual",
  });
  assert.equal(response.status, 303);
  assert.equal(response.headers.get("location"), "/groups");

  const verifyDatabase = openDatabase();
  const membership = verifyDatabase.prepare(`
    SELECT 1 FROM study_group_members
    WHERE study_group_id = 1 AND user_id = 2
  `).get();
  verifyDatabase.close();
  assert.ok(membership);
});

test("AC-4 joining a full group through HTTP is refused with 409", async (t) => {
  const databasePath = path.join(process.cwd(), "full-group-route-test.tmp");
  fs.rmSync(databasePath, { force: true });
  prepareDatabase(databasePath);

  t.after(() => {
    delete process.env.DATABASE_PATH;
    fs.rmSync(databasePath, { force: true });
  });

  const database = openDatabase();
  database.prepare(`
    INSERT INTO users (id, email, password_hash, name)
    VALUES (2, 'student-two@example.com', ?, 'Student Two')
  `).run(bcrypt.hashSync("student234", 12));
  database.prepare(`
    INSERT INTO courses (id, course_name, description)
    VALUES (1, 'Web Development', 'Course description')
  `).run();
  database.prepare(`
    INSERT INTO study_groups
      (id, name, description, course_id, owner_id, capacity)
    VALUES (1, 'Full Group', 'No spots left', 1, 1, 1)
  `).run();
  database.prepare(`
    INSERT INTO study_group_members (study_group_id, user_id)
    VALUES (1, 1)
  `).run();
  database.close();

  const app = createApp();
  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => server.close());
  const { port } = server.address();
  const login = await fetch(`http://127.0.0.1:${port}/login`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: "email=student-two%40example.com&password=student234",
    redirect: "manual",
  });
  const cookie = login.headers.get("set-cookie").split(";")[0];

  const response = await fetch(`http://127.0.0.1:${port}/groups/1/join`, {
    method: "POST",
    headers: { cookie },
    redirect: "manual",
  });
  assert.equal(response.status, 409);

  const verifyDatabase = openDatabase();
  const membership = verifyDatabase.prepare(`
    SELECT 1 FROM study_group_members
    WHERE study_group_id = 1 AND user_id = 2
  `).get();
  verifyDatabase.close();
  assert.equal(membership, undefined);
});

test("AC-4 joining a full group is refused with 409", () => {
  const databasePath = path.join(process.cwd(), "full-group-test.tmp");
  fs.rmSync(databasePath, { force: true });
  prepareDatabase(databasePath);

  const database = openDatabase();
  database.prepare(`
    INSERT INTO users (id, email, password_hash, name)
    VALUES (2, 'other@example.com', ?, 'Other Student')
  `).run(bcrypt.hashSync("other123", 12));
  database.prepare(`
    INSERT INTO courses (id, course_name, description)
    VALUES (1, 'Web Development', 'Course description')
  `).run();
  database.prepare(`
    INSERT INTO study_groups
      (id, name, description, course_id, owner_id, capacity)
    VALUES (1, 'Full Group', 'No capacity remains', 1, 1, 1)
  `).run();
  database.prepare(`
    INSERT INTO study_group_members (study_group_id, user_id)
    VALUES (1, 1)
  `).run();
  database.close();

  assert.throws(
    () => joinGroup(1, 2),
    (error) => error.statusCode === 409,
  );

  const verifyDatabase = openDatabase();
  const member = verifyDatabase.prepare(`
    SELECT 1 FROM study_group_members
    WHERE study_group_id = 1 AND user_id = 2
  `).get();
  verifyDatabase.close();
  assert.equal(member, undefined);

  delete process.env.DATABASE_PATH;
  fs.rmSync(databasePath, { force: true });
});

test("AC-7 joining a group already joined is refused with 409", () => {
  const databasePath = path.join(process.cwd(), "existing-member-test.tmp");
  fs.rmSync(databasePath, { force: true });
  prepareDatabase(databasePath);

  const database = openDatabase();
  database.prepare(`
    INSERT INTO users (id, email, password_hash, name)
    VALUES (2, 'member@example.com', ?, 'Existing Member')
  `).run(bcrypt.hashSync("member123", 12));
  database.prepare(`
    INSERT INTO courses (id, course_name, description)
    VALUES (1, 'Web Development', 'Course description')
  `).run();
  database.prepare(`
    INSERT INTO study_groups
      (id, name, description, course_id, owner_id, capacity)
    VALUES (1, 'Existing Member Group', 'Already joined', 1, 1, 5)
  `).run();
  database.prepare(`
    INSERT INTO study_group_members (study_group_id, user_id)
    VALUES (1, 2)
  `).run();
  database.close();

  assert.throws(
    () => joinGroup(1, 2),
    (error) => error.statusCode === 409,
  );

  const verifyDatabase = openDatabase();
  const count = verifyDatabase.prepare(`
    SELECT COUNT(*) AS count FROM study_group_members
    WHERE study_group_id = 1 AND user_id = 2
  `).get().count;
  verifyDatabase.close();
  assert.equal(count, 1);

  delete process.env.DATABASE_PATH;
  fs.rmSync(databasePath, { force: true });
});

test("AC-9 joining a group already owned is refused with 409", () => {
  const databasePath = path.join(process.cwd(), "owner-join-test.tmp");
  fs.rmSync(databasePath, { force: true });
  prepareDatabase(databasePath);

  const database = openDatabase();
  database.prepare(`
    INSERT INTO courses (id, course_name, description)
    VALUES (1, 'Web Development', 'Course description')
  `).run();
  database.prepare(`
    INSERT INTO study_groups
      (id, name, description, course_id, owner_id, capacity)
    VALUES (1, 'Owned Group', 'Owner cannot join', 1, 1, 5)
  `).run();
  database.close();

  assert.throws(
    () => joinGroup(1, 1),
    (error) => error.statusCode === 409,
  );

  const verifyDatabase = openDatabase();
  const member = verifyDatabase.prepare(`
    SELECT 1 FROM study_group_members
    WHERE study_group_id = 1 AND user_id = 1
  `).get();
  verifyDatabase.close();
  assert.equal(member, undefined);

  delete process.env.DATABASE_PATH;
  fs.rmSync(databasePath, { force: true });
});

test("AC-10 leaving a group already owned is refused with 409", () => {
  const databasePath = path.join(process.cwd(), "owner-leave-test.tmp");
  fs.rmSync(databasePath, { force: true });
  prepareDatabase(databasePath);

  const database = openDatabase();
  database.prepare(`
    INSERT INTO courses (id, course_name, description)
    VALUES (1, 'Web Development', 'Course description')
  `).run();
  database.prepare(`
    INSERT INTO study_groups
      (id, name, description, course_id, owner_id, capacity)
    VALUES (1, 'Owned Group', 'Owner cannot leave', 1, 1, 5)
  `).run();
  database.close();

  assert.throws(
    () => leaveGroup(1, 1),
    (error) => error.statusCode === 409,
  );

  const verifyDatabase = openDatabase();
  const ownerId = verifyDatabase.prepare(`
    SELECT owner_id FROM study_groups WHERE id = 1
  `).get().owner_id;
  verifyDatabase.close();
  assert.equal(ownerId, 1);

  delete process.env.DATABASE_PATH;
  fs.rmSync(databasePath, { force: true });
});

test("AC-11 joining or leaving a missing group returns 404 without changing memberships", () => {
  const databasePath = path.join(process.cwd(), "missing-group-test.tmp");
  fs.rmSync(databasePath, { force: true });
  prepareDatabase(databasePath);

  const database = openDatabase();
  database.prepare(`
    INSERT INTO courses (id, course_name, description)
    VALUES (1, 'Web Development', 'Course description')
  `).run();
  database.prepare(`
    INSERT INTO study_groups
      (id, name, description, course_id, owner_id, capacity)
    VALUES (1, 'Existing Group', 'Membership must remain unchanged', 1, 1, 5)
  `).run();
  database.prepare(`
    INSERT INTO study_group_members (study_group_id, user_id)
    VALUES (1, 1)
  `).run();
  database.close();

  assert.throws(
    () => joinGroup(999, 1),
    (error) => error.statusCode === 404,
  );
  assert.throws(
    () => leaveGroup(999, 1),
    (error) => error.statusCode === 404,
  );

  const verifyDatabase = openDatabase();
  const memberships = verifyDatabase.prepare(`
    SELECT study_group_id, user_id FROM study_group_members
  `).all();
  verifyDatabase.close();
  assert.equal(memberships.length, 1);
  assert.equal(memberships[0].study_group_id, 1);
  assert.equal(memberships[0].user_id, 1);

  delete process.env.DATABASE_PATH;
  fs.rmSync(databasePath, { force: true });
});

test("AC-12 signed-in member sees owned and joined groups", () => {
  const databasePath = path.join(process.cwd(), "my-groups-test.tmp");
  fs.rmSync(databasePath, { force: true });
  prepareDatabase(databasePath);

  const database = openDatabase();
  database.prepare(`
    INSERT INTO users (id, email, password_hash, name)
    VALUES (2, 'other-owner@example.com', ?, 'Other Owner')
  `).run(bcrypt.hashSync("other123", 12));
  database.prepare(`
    INSERT INTO courses (id, course_name, description)
    VALUES (1, 'Web Development', 'Course description')
  `).run();
  const insertGroup = database.prepare(`
    INSERT INTO study_groups
      (id, name, description, course_id, owner_id, capacity)
    VALUES (?, ?, ?, 1, ?, 5)
  `);
  insertGroup.run(1, "Owned Group", "Owned by student", 1);
  insertGroup.run(2, "Joined Group", "Joined by student", 2);
  insertGroup.run(3, "Unrelated Group", "Not accessible to student", 2);
  database.prepare(`
    INSERT INTO study_group_members (study_group_id, user_id)
    VALUES (2, 1)
  `).run();
  database.close();

  const groups = getMyGroups(1);
  assert.deepEqual(groups.map((group) => group.id), [1, 2]);
  assert.ok(groups.every((group) =>
    group.name && group.description && group.owner_name &&
    Number.isInteger(group.member_count) && group.capacity,
  ));

  delete process.env.DATABASE_PATH;
  fs.rmSync(databasePath, { force: true });
});

test("AC-14 each group in my groups links to its details", async (t) => {
  const databasePath = path.join(process.cwd(), "my-groups-links-test.tmp");
  fs.rmSync(databasePath, { force: true });
  prepareDatabase(databasePath);

  t.after(() => {
    delete process.env.DATABASE_PATH;
    fs.rmSync(databasePath, { force: true });
  });

  const database = openDatabase();
  database.prepare(`
    INSERT INTO users (id, email, password_hash, name)
    VALUES (2, 'other-owner@example.com', ?, 'Other Owner')
  `).run(bcrypt.hashSync("other123", 12));
  database.prepare(`
    INSERT INTO courses (id, course_name, description)
    VALUES (1, 'Web Development', 'Course description')
  `).run();
  const insertGroup = database.prepare(`
    INSERT INTO study_groups
      (id, name, description, course_id, owner_id, capacity)
    VALUES (?, ?, ?, 1, ?, 5)
  `);
  insertGroup.run(1, "Owned Group", "Owned by student", 1);
  insertGroup.run(2, "Joined Group", "Joined by student", 2);
  database.prepare(`
    INSERT INTO study_group_members (study_group_id, user_id)
    VALUES (2, 1)
  `).run();
  database.close();

  const app = createApp();
  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => server.close());
  const { port } = server.address();
  const login = await fetch(`http://127.0.0.1:${port}/login`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: "email=student%40example.com&password=student123",
    redirect: "manual",
  });
  const cookie = login.headers.get("set-cookie").split(";")[0];

  const response = await fetch(`http://127.0.0.1:${port}/my-groups`, {
    headers: { cookie },
  });
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /href="\/groups\/1"/);
  assert.match(html, /href="\/groups\/2"/);
});

test("AC-15 Leave Group is shown only for groups the student does not own", async (t) => {
  const databasePath = path.join(process.cwd(), "my-groups-leave-button-test.tmp");
  fs.rmSync(databasePath, { force: true });
  prepareDatabase(databasePath);

  t.after(() => {
    delete process.env.DATABASE_PATH;
    fs.rmSync(databasePath, { force: true });
  });

  const database = openDatabase();
  database.prepare(`
    INSERT INTO users (id, email, password_hash, name)
    VALUES (2, 'other-owner@example.com', ?, 'Other Owner')
  `).run(bcrypt.hashSync("other123", 12));
  database.prepare(`
    INSERT INTO courses (id, course_name, description)
    VALUES (1, 'Web Development', 'Course description')
  `).run();
  const insertGroup = database.prepare(`
    INSERT INTO study_groups
      (id, name, description, course_id, owner_id, capacity)
    VALUES (?, ?, ?, 1, ?, 5)
  `);
  insertGroup.run(1, "Owned Group", "Owned by student", 1);
  insertGroup.run(2, "Joined Group", "Joined by student", 2);
  database.prepare(`
    INSERT INTO study_group_members (study_group_id, user_id)
    VALUES (2, 1)
  `).run();
  database.close();

  const app = createApp();
  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => server.close());
  const { port } = server.address();
  const login = await fetch(`http://127.0.0.1:${port}/login`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: "email=student%40example.com&password=student123",
    redirect: "manual",
  });
  const cookie = login.headers.get("set-cookie").split(";")[0];

  const response = await fetch(`http://127.0.0.1:${port}/my-groups`, {
    headers: { cookie },
  });
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /action="\/groups\/2\/leave"[^>]*>[\s\S]*?<button[^>]*>Leave Group<\/button>/);
  assert.doesNotMatch(html, /action="\/groups\/1\/leave"/);
});

test("AC-16 leaving a group deletes the student's membership", async (t) => {
  const databasePath = path.join(process.cwd(), "leave-group-route-test.tmp");
  fs.rmSync(databasePath, { force: true });
  prepareDatabase(databasePath);

  t.after(() => {
    delete process.env.DATABASE_PATH;
    fs.rmSync(databasePath, { force: true });
  });

  const database = openDatabase();
  database.prepare(`
    INSERT INTO users (id, email, password_hash, name)
    VALUES (2, 'other-owner@example.com', ?, 'Other Owner')
  `).run(bcrypt.hashSync("other123", 12));
  database.prepare(`
    INSERT INTO courses (id, course_name, description)
    VALUES (1, 'Web Development', 'Course description')
  `).run();
  database.prepare(`
    INSERT INTO study_groups
      (id, name, description, course_id, owner_id, capacity)
    VALUES (1, 'Joined Group', 'Student can leave', 1, 2, 5)
  `).run();
  database.prepare(`
    INSERT INTO study_group_members (study_group_id, user_id)
    VALUES (1, 1)
  `).run();
  database.close();

  const app = createApp();
  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => server.close());
  const { port } = server.address();
  const login = await fetch(`http://127.0.0.1:${port}/login`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: "email=student%40example.com&password=student123",
    redirect: "manual",
  });
  const cookie = login.headers.get("set-cookie").split(";")[0];

  const response = await fetch(`http://127.0.0.1:${port}/groups/1/leave`, {
    method: "POST",
    headers: { cookie },
    redirect: "manual",
  });
  assert.equal(response.status, 303);
  assert.equal(response.headers.get("location"), "/my-groups");

  const verifyDatabase = openDatabase();
  const membership = verifyDatabase.prepare(`
    SELECT 1 FROM study_group_members
    WHERE study_group_id = 1 AND user_id = 1
  `).get();
  verifyDatabase.close();
  assert.equal(membership, undefined);
});

test("AC-17 visitor opening my groups is redirected to sign in", async (t) => {
  const app = createApp();
  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => server.close());
  const { port } = server.address();

  const response = await fetch(`http://127.0.0.1:${port}/my-groups`, {
    redirect: "manual",
  });
  assert.equal(response.status, 302);
  assert.equal(response.headers.get("location"), "/login");
});

test("AC-13 non-member cannot access study group details", () => {
  const databasePath = path.join(process.cwd(), "group-details-auth-test.tmp");
  fs.rmSync(databasePath, { force: true });
  prepareDatabase(databasePath);

  const database = openDatabase();
  database.prepare(`
    INSERT INTO users (id, email, password_hash, name)
    VALUES (2, 'visitor@example.com', ?, 'Non-member')
  `).run(bcrypt.hashSync("visitor123", 12));
  database.prepare(`
    INSERT INTO courses (id, course_name, description)
    VALUES (1, 'Web Development', 'Course description')
  `).run();
  database.prepare(`
    INSERT INTO study_groups
      (id, name, description, course_id, owner_id, capacity)
    VALUES (1, 'Private Details', 'Members only', 1, 1, 5)
  `).run();
  database.close();

  assert.throws(
    () => getGroupDetails(1, 2),
    (error) => error.statusCode === 403,
  );

  delete process.env.DATABASE_PATH;
  fs.rmSync(databasePath, { force: true });
});

test("AC-6 deleting a study group removes it from the list", () => {
  const databasePath = path.join(process.cwd(), "delete-group-test.tmp");
  fs.rmSync(databasePath, { force: true });
  prepareDatabase(databasePath);

  const database = openDatabase();
  database.prepare(`
    INSERT INTO courses (id, course_name, description)
    VALUES (1, 'Web Development', 'Course description')
  `).run();
  database.prepare(`
    INSERT INTO study_groups
      (id, name, description, course_id, owner_id, capacity)
    VALUES (1, 'Temporary Group', 'Temporary description', 1, 1, 5)
  `).run();
  database.prepare(`
    INSERT INTO study_groups
      (id, name, description, course_id, owner_id, capacity)
    VALUES (2, 'Remaining Group', 'Remaining description', 1, 1, 5)
  `).run();
  database.close();

  assert.equal(getStudyGroups().length, 2);

  const deleteDatabase = openDatabase();
  deleteDatabase.prepare("DELETE FROM study_groups WHERE id = 1").run();
  deleteDatabase.close();

  const remaining = getStudyGroups();
  assert.equal(remaining.length, 1);
  assert.equal(remaining[0].name, "Remaining Group");

  delete process.env.DATABASE_PATH;
  fs.rmSync(databasePath, { force: true });
});
