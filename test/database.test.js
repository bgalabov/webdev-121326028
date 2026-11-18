const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const { openDatabase, migrate } = require("../src/data/database");

test("database slice creates courses and four seeded study groups", (t) => {
  const databasePath = path.join(process.cwd(), "test-db.tmp");
  fs.rmSync(databasePath, { force: true });
  process.env.DATABASE_PATH = databasePath;

  t.after(() => {
    delete process.env.DATABASE_PATH;
    fs.rmSync(databasePath, { force: true });
  });

  const database = openDatabase();
  migrate(database);

  const courseColumns = database.prepare("PRAGMA table_info(courses)").all();
  assert.deepEqual(
    courseColumns.map((column) => column.name),
    ["id", "course_name", "description"],
  );

  const insertCourse = database.prepare(`
    INSERT OR IGNORE INTO courses (id, course_name, description)
    VALUES (?, ?, ?)
  `);
  insertCourse.run(1, "Web Development", "Build modern web applications.");

  const insertGroup = database.prepare(`
    INSERT OR IGNORE INTO study_groups
      (id, name, description, course_id, owner_id, capacity)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const insertUser = database.prepare(`
    INSERT OR IGNORE INTO users (id, email, password_hash, name)
    VALUES (?, ?, ?, ?)
  `);
  insertUser.run(1, "student@example.com", "seed-hash", "Seed Student");

  for (let id = 1; id <= 4; id += 1) {
    insertGroup.run(id, `Group ${id}`, `Description ${id}`, 1, 1, 6);
  }

  const groups = database.prepare(`
    SELECT study_groups.id, study_groups.name, study_groups.course_id
    FROM study_groups
    JOIN courses ON courses.id = study_groups.course_id
  `).all();

  assert.equal(groups.length, 4);
  assert.ok(groups.every((group) => group.course_id === 1));

  database.close();
});
