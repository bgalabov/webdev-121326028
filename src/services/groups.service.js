const { listStudyGroups } = require("../data/groups.data");

function getStudyGroups() {
  return listStudyGroups();
}

module.exports = { getStudyGroups };
