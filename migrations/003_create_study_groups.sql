CREATE TABLE IF NOT EXISTS study_groups (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  course_id INTEGER NOT NULL,
  owner_id INTEGER NOT NULL,
  capacity INTEGER NOT NULL,
  FOREIGN KEY (course_id) REFERENCES courses(id),
  FOREIGN KEY (owner_id) REFERENCES users(id)
);
