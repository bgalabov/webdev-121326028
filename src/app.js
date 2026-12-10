require("dotenv").config();

const express = require("express");
const session = require("express-session");
const authRoutes = require("./routes/auth.routes");
const groupsRoutes = require("./routes/groups.routes");

function requireSignIn(request, response, next) {
  if (!request.session.user) {
    return response.redirect("/login");
  }
  next();
}

function createApp() {
  const app = express();
  app.use(express.urlencoded({ extended: false }));
  app.use(
    session({
      secret: process.env.SESSION_SECRET || "development-only-session-secret",
      resave: false,
      saveUninitialized: false,
    }),
  );

  app.use(authRoutes);

  app.use("/groups", requireSignIn);
  app.use(groupsRoutes);
  app.get("/my-groups", requireSignIn, (request, response) => {
    response.type("text").send("My groups screen");
  });
  app.get("/groups/:id", requireSignIn, (request, response) => {
    response.type("text").send(`Study group ${request.params.id}`);
  });

  app.use((error, request, response, next) => {
    console.error(error);
    response.status(500).type("text").send("The sign-in service could not complete the request.");
  });

  return app;
}

module.exports = { createApp, requireSignIn };
