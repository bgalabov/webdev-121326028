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
      study_groups.is_private,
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
      study_groups.capacity,
      study_groups.is_private
    ORDER BY study_groups.id
  `).all();
  database.close();
  return groups;
}

function listMyStudyGroups(userId) {
  const database = openDatabase();
  const groups = database.prepare(`
    SELECT
      study_groups.id,
      study_groups.name,
      study_groups.description,
      study_groups.owner_id,
      users.name AS owner_name,
      study_groups.capacity,
      COUNT(study_group_members.user_id) AS member_count
    FROM study_groups
    JOIN users ON users.id = study_groups.owner_id
    LEFT JOIN study_group_members
      ON study_group_members.study_group_id = study_groups.id
    WHERE study_groups.owner_id = ?
      OR study_groups.id IN (
        SELECT study_group_id
        FROM study_group_members
        WHERE user_id = ?
      )
    GROUP BY
      study_groups.id,
      study_groups.name,
      study_groups.description,
      study_groups.owner_id,
      users.name,
      study_groups.capacity
    ORDER BY study_groups.id
  `).all(userId, userId);
  database.close();
  return groups;
}

function findStudyGroupDetails(studyGroupId) {
  const database = openDatabase();
  const group = database.prepare(`
    SELECT
      study_groups.id,
      study_groups.name,
      study_groups.description,
      study_groups.owner_id,
      users.name AS owner_name,
      study_groups.capacity,
      study_groups.is_private,
      COUNT(study_group_members.user_id) AS member_count
    FROM study_groups
    JOIN users ON users.id = study_groups.owner_id
    LEFT JOIN study_group_members
      ON study_group_members.study_group_id = study_groups.id
    WHERE study_groups.id = ?
    GROUP BY
      study_groups.id,
      study_groups.name,
      study_groups.description,
      study_groups.owner_id,
      users.name,
      study_groups.capacity,
      study_groups.is_private
  `).get(studyGroupId);
  database.close();
  return group;
}

function getStudyGroupCapacity(studyGroupId) {
  const database = openDatabase();
  const group = database.prepare(`
    SELECT
      study_groups.id,
      study_groups.owner_id,
      study_groups.capacity,
      study_groups.is_private,
      COUNT(study_group_members.user_id) AS member_count
    FROM study_groups
    LEFT JOIN study_group_members
      ON study_group_members.study_group_id = study_groups.id
    WHERE study_groups.id = ?
    GROUP BY
      study_groups.id,
      study_groups.owner_id,
      study_groups.capacity,
      study_groups.is_private
  `).get(studyGroupId);
  database.close();
  return group;
}

function addStudyGroupMember(studyGroupId, userId) {
  const database = openDatabase();
  const result = database.prepare(`
    INSERT INTO study_group_members (study_group_id, user_id)
    VALUES (?, ?)
  `).run(studyGroupId, userId);
  database.close();
  return result.changes === 1;
}

function isStudyGroupMember(studyGroupId, userId) {
  const database = openDatabase();
  const membership = database.prepare(`
    SELECT 1
    FROM study_group_members
    WHERE study_group_id = ? AND user_id = ?
  `).get(studyGroupId, userId);
  database.close();
  return Boolean(membership);
}

function removeStudyGroupMember(studyGroupId, userId) {
  const database = openDatabase();
  const result = database.prepare(`
    DELETE FROM study_group_members
    WHERE study_group_id = ? AND user_id = ?
  `).run(studyGroupId, userId);
  database.close();
  return result.changes === 1;
}

module.exports = {
  listStudyGroups,
  listMyStudyGroups,
  findStudyGroupDetails,
  getStudyGroupCapacity,
  addStudyGroupMember,
  isStudyGroupMember,
  removeStudyGroupMember,
};
