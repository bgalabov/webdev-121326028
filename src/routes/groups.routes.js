const express = require("express");
const {
  getStudyGroups,
  getMyGroups,
  joinGroup,
  leaveGroup,
} = require("../services/groups.service");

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
      ${group.is_private
    ? `<button type="button">Request to Join</button>`
    : `<form method="post" action="/groups/${group.id}/join">
        <button type="submit">Join</button>
      </form>`}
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

function myGroupsPage(groups, userId) {
  const cards = groups.map((group) => `
    <article>
      <h2><a href="/groups/${group.id}">${escapeHtml(group.name)}</a></h2>
      <p>${escapeHtml(group.description)}</p>
      <p>Owner: ${escapeHtml(group.owner_name)}</p>
      <p>${group.member_count} / ${group.capacity} members</p>
      ${group.owner_id === userId ? "" : `
      <form method="post" action="/groups/${group.id}/leave">
        <button type="submit">Leave Group</button>
      </form>`}
    </article>
  `).join("");

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>My Groups</title>
  </head>
  <body>
    <main>
      <h1>My Groups</h1>
      ${cards || "<p>You have not joined or created any study groups yet.</p>"}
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

router.get("/my-groups", (request, response, next) => {
  try {
    const userId = request.session.user.id;
    response.type("html").send(myGroupsPage(getMyGroups(userId), userId));
  } catch (error) {
    next(error);
  }
});

router.post("/groups/:id/join", (request, response, next) => {
  try {
    joinGroup(Number(request.params.id), request.session.user.id);
    response.redirect(303, "/groups");
  } catch (error) {
    next(error);
  }
});

router.post("/groups/:id/leave", (request, response, next) => {
  try {
    leaveGroup(Number(request.params.id), request.session.user.id);
    response.redirect(303, "/my-groups");
  } catch (error) {
    next(error);
  }
});

module.exports = router;
