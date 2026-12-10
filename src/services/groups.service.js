const {
  listStudyGroups,
  getStudyGroupCapacity,
  addStudyGroupMember,
} = require("../data/groups.data");

function getStudyGroups() {
  return listStudyGroups();
}

function joinGroup(studyGroupId, userId) {
  const group = getStudyGroupCapacity(studyGroupId);
  if (group && group.member_count >= group.capacity) {
    const error = new Error("Study group is full.");
    error.statusCode = 409;
    throw error;
  }

  if (!group) {
    const error = new Error("Study group not found.");
    error.statusCode = 404;
    throw error;
  }

  addStudyGroupMember(studyGroupId, userId);
}

module.exports = { getStudyGroups, joinGroup };
