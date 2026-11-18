const { openDatabase } = require("./database");

function findUserByEmail(email) {
  const database = openDatabase();
  const user = database
    .prepare("SELECT id, email, password_hash, name FROM users WHERE email = ?")
    .get(email);
  database.close();
  return user;
}

module.exports = { findUserByEmail };
