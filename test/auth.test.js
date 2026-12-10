const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const bcrypt = require("bcrypt");

const { openDatabase, migrate } = require("../src/data/database");
const { signIn } = require("../src/services/auth.service");
const { createApp } = require("../src/app");

test("AC-1 sign-in and protected routes require a session", async (t) => {
  const databasePath = path.join(process.cwd(), "auth-test.tmp");
  fs.rmSync(databasePath, { force: true });
  process.env.DATABASE_PATH = databasePath;

  t.after(() => {
    delete process.env.DATABASE_PATH;
    fs.rmSync(databasePath, { force: true });
  });

  const database = openDatabase();
  migrate(database);
  database.prepare(`
    INSERT INTO users (id, email, password_hash, name)
    VALUES (?, ?, ?, ?)
  `).run(1, "student@example.com", bcrypt.hashSync("student123", 12), "Seed Student");
  database.close();

  assert.deepEqual(
    await signIn("student@example.com", "student123"),
    { id: 1, email: "student@example.com", name: "Seed Student" },
  );
  assert.equal(await signIn("student@example.com", "wrong"), null);
  assert.equal(await signIn("missing@example.com", "student123"), null);
});

test("AC-1 protected paths redirect to /login without a session", async (t) => {
  delete process.env.DATABASE_PATH;
  const app = createApp();
  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => server.close());

  const { port } = server.address();
  for (const protectedPath of ["/groups", "/groups/1", "/my-groups"]) {
    const response = await fetch(`http://127.0.0.1:${port}${protectedPath}`, {
      redirect: "manual",
    });
    assert.equal(response.status, 302);
    assert.equal(response.headers.get("location"), "/login");
  }

  const login = await fetch(`http://127.0.0.1:${port}/login`);
  assert.equal(login.status, 200);
  const html = await login.text();
  assert.match(html, /<title>Sign in - Study Groups<\/title>/);
});
