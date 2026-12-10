const {
  listStudyGroups,
  listMyStudyGroups,
  findStudyGroupDetails,
  getStudyGroupCapacity,
  addStudyGroupMember,
  isStudyGroupMember,
  removeStudyGroupMember,
} = require("../data/groups.data");

function getStudyGroups() {
  return listStudyGroups();
}

function getMyGroups(userId) {
  return listMyStudyGroups(userId);
}

function getGroupDetails(studyGroupId, userId) {
  const group = findStudyGroupDetails(studyGroupId);
  if (!group) {
    const error = new Error("Study group not found.");
    error.statusCode = 404;
    throw error;
  }

  if (group.owner_id !== userId && !isStudyGroupMember(studyGroupId, userId)) {
    const error = new Error("You are not a member of this study group.");
    error.statusCode = 403;
    throw error;
  }

  return group;
}

function joinGroup(studyGroupId, userId) {
  const group = getStudyGroupCapacity(studyGroupId);
  if (!group) {
    const error = new Error("Study group not found.");
    error.statusCode = 404;
    throw error;
  }

  if (group.owner_id === userId) {
    const error = new Error("Study group owners cannot join their own group.");
    error.statusCode = 409;
    throw error;
  }

  if (group.is_private) {
    const error = new Error("Private study groups require owner approval.");
    error.statusCode = 409;
    throw error;
  }

  if (isStudyGroupMember(studyGroupId, userId)) {
    const error = new Error("Student is already a member of this study group.");
    error.statusCode = 409;
    throw error;
  }

  if (group.member_count >= group.capacity) {
    const error = new Error("Study group is full.");
    error.statusCode = 409;
    throw error;
  }

  addStudyGroupMember(studyGroupId, userId);
}

function leaveGroup(studyGroupId, userId) {
  const group = getStudyGroupCapacity(studyGroupId);
  if (!group) {
    const error = new Error("Study group not found.");
    error.statusCode = 404;
    throw error;
  }

  if (group.owner_id === userId) {
    const error = new Error("Study group owners cannot leave their own group.");
    error.statusCode = 409;
    throw error;
  }

  removeStudyGroupMember(studyGroupId, userId);
}

module.exports = {
  getStudyGroups,
  getMyGroups,
  getGroupDetails,
  joinGroup,
  leaveGroup,
};
