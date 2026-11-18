const { DatabaseSync } = require("node:sqlite");
const fs = require("node:fs");
const path = require("node:path");

const migrationsDirectory = path.join(process.cwd(), "migrations");

function openDatabase() {
  const databasePath = process.env.DATABASE_PATH || path.join(process.cwd(), "study_groups.db");
  const database = new DatabaseSync(databasePath);
  database.exec("PRAGMA foreign_keys = ON;");
  return database;
}

function migrate(database) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS migrations (
      name TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const applied = new Set(
    database.prepare("SELECT name FROM migrations").all().map((row) => row.name),
  );

  const migrationFiles = fs
    .readdirSync(migrationsDirectory)
    .filter((fileName) => /^\d+.*\.sql$/.test(fileName))
    .sort();

  for (const fileName of migrationFiles) {
    if (applied.has(fileName)) continue;

    const sql = fs.readFileSync(path.join(migrationsDirectory, fileName), "utf8");
    database.exec("BEGIN;");
    try {
      database.exec(sql);
      database
        .prepare("INSERT INTO migrations (name) VALUES (?)")
        .run(fileName);
      database.exec("COMMIT;");
    } catch (error) {
      database.exec("ROLLBACK;");
      throw error;
    }
  }
}

module.exports = { openDatabase, migrate };

if (require.main === module) {
  const database = openDatabase();
  migrate(database);
  database.close();
  const databasePath = process.env.DATABASE_PATH || path.join(process.cwd(), "study_groups.db");
  console.log(`Database ready at ${databasePath}`);
}
