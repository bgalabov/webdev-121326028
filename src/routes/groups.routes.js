const express = require("express");
const { getStudyGroups } = require("../services/groups.service");

const router = express.Router();

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function groupsPage(groups) {
  const cards = groups.map((group) => `
    <article>
      <h2>${escapeHtml(group.name)}</h2>
      <p>${escapeHtml(group.description)}</p>
      <p>Owner: ${escapeHtml(group.owner_name)}</p>
      <p>${group.member_count} / ${group.capacity} members</p>
    </article>
  `).join("");

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Study Groups</title>
  </head>
  <body>
    <main>
      <h1>Study Groups</h1>
      ${cards || "<p>No study groups are available.</p>"}
      <form method="post" action="/logout">
        <button type="submit">Sign out</button>
      </form>
    </main>
  </body>
</html>`;
}

router.get("/groups", (request, response, next) => {
  try {
    response.type("html").send(groupsPage(getStudyGroups()));
  } catch (error) {
    next(error);
  }
});

module.exports = router;
