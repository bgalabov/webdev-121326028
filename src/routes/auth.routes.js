const express = require("express");
const { signIn } = require("../services/auth.service");

const router = express.Router();

function loginPage(errorMessage = "") {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Sign in - Study Groups</title>
  </head>
  <body>
    <main>
      <h1>Sign in</h1>
      ${errorMessage ? `<p role="alert">${errorMessage}</p>` : ""}
      <form method="post" action="/login">
        <label for="email">Email</label>
        <input id="email" name="email" type="email" autocomplete="email" required>
        <label for="password">Password</label>
        <input id="password" name="password" type="password" autocomplete="current-password" required>
        <button type="submit">Sign in</button>
      </form>
    </main>
  </body>
</html>`;
}

router.get("/login", (request, response) => {
  if (request.session.user) {
    return response.redirect("/groups");
  }
  response.type("html").send(loginPage());
});

router.post("/login", async (request, response, next) => {
  try {
    const user = await signIn(request.body.email, request.body.password);
    if (!user) {
      return response.status(401).type("html").send(loginPage("Email or password is incorrect."));
    }
    request.session.user = user;
    return response.redirect("/groups");
  } catch (error) {
    next(error);
  }
});

router.post("/logout", (request, response, next) => {
  request.session.destroy((error) => {
    if (error) return next(error);
    response.redirect("/login");
  });
});

module.exports = router;
