const { openDatabase, migrate } = require("./database");
const bcrypt = require("bcrypt");

const database = openDatabase();
migrate(database);

const insertCourse = database.prepare(`
  INSERT OR IGNORE INTO courses (id, course_name, description)
  VALUES (?, ?, ?)
`);
insertCourse.run(1, "Web Development", "Build modern web applications.");
insertCourse.run(2, "Algorithms", "Study data structures and algorithms.");
insertCourse.run(3, "Databases", "Learn relational database design and SQL.");

const insertUser = database.prepare(`
  INSERT INTO users (id, email, password_hash, name)
  VALUES (?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET
    email = excluded.email,
    password_hash = excluded.password_hash,
    name = excluded.name
`);
insertUser.run(
  1,
  "student@example.com",
  bcrypt.hashSync("student123", 12),
  "Seed Student",
);

const insertGroup = database.prepare(`
  INSERT OR IGNORE INTO study_groups
    (id, name, description, course_id, owner_id, capacity)
  VALUES (?, ?, ?, ?, ?, ?)
`);
insertGroup.run(
  1,
  "Web Lab Partners",
  "Practice HTML, CSS and JavaScript together.",
  1,
  1,
  6,
);
insertGroup.run(
  2,
  "Algorithm Builders",
  "Work through algorithm problems and explanations.",
  2,
  1,
  8,
);
insertGroup.run(
  3,
  "Database Designers",
  "Design schemas and review SQL queries.",
  3,
  1,
  5,
);
insertGroup.run(
  4,
  "Web Project Crew",
  "Plan and build a complete web project.",
  1,
  1,
  10,
);

const addMember = database.prepare(`
  INSERT OR IGNORE INTO study_group_members (study_group_id, user_id)
  VALUES (?, ?)
`);
for (let studyGroupId = 1; studyGroupId <= 4; studyGroupId += 1) {
  addMember.run(studyGroupId, 1);
}

database.close();
