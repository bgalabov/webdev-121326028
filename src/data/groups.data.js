const { openDatabase } = require("./database");

function listStudyGroups() {
  const database = openDatabase();
  const groups = database.prepare(`
    SELECT
      study_groups.id,
      study_groups.name,
      study_groups.description,
      users.name AS owner_name,
      study_groups.capacity,
      COUNT(study_group_members.user_id) AS member_count
    FROM study_groups
    JOIN users ON users.id = study_groups.owner_id
    LEFT JOIN study_group_members
      ON study_group_members.study_group_id = study_groups.id
    GROUP BY
      study_groups.id,
      study_groups.name,
      study_groups.description,
      users.name,
      study_groups.capacity
    ORDER BY study_groups.id
  `).all();
  database.close();
  return groups;
}

module.exports = { listStudyGroups };
