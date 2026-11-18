const { createApp } = require("./app");
const { openDatabase, migrate } = require("./data/database");

const database = openDatabase();
migrate(database);
database.close();

const port = Number(process.env.PORT || 3000);
createApp().listen(port, () => {
  console.log(`Study Groups app listening on http://localhost:${port}`);
});
