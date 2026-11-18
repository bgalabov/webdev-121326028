const bcrypt = require("bcrypt");
const { findUserByEmail } = require("../data/auth.data");

async function signIn(email, password) {
  const normalizedEmail = String(email || "").trim().toLowerCase();
  const user = findUserByEmail(normalizedEmail);
  if (!user) return null;

  const matches = await bcrypt.compare(String(password || ""), user.password_hash);
  if (!matches) return null;

  return { id: user.id, email: user.email, name: user.name };
}

module.exports = { signIn };
