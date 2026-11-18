CREATE TABLE IF NOT EXISTS study_group_members (
  study_group_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  PRIMARY KEY (study_group_id, user_id),
  FOREIGN KEY (study_group_id) REFERENCES study_groups(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
