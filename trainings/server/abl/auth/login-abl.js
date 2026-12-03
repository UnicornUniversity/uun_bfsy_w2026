const { createToken, publicUser, verifyPassword, verifyUnknownPassword } = require("../../auth");
const tokenDao = require("../../dao/token-dao");
const userDao = require("../../dao/user-dao");
const { AppError } = require("../../errors");

async function loginAbl(db, body) {
  const username = typeof body.username === "string" ? body.username : "";
  const password = typeof body.password === "string" ? body.password : "";
  const user = await userDao.findByUsername(db, username.trim().toLowerCase());
  const matches = user ? await verifyPassword(password, user.passwordSalt, user.passwordHash) : false;
  if (!user) await verifyUnknownPassword(password);
  if (!matches) {
    throw new AppError(401, "unauthenticated", "Username or password is wrong.");
  }
  const token = createToken();
  await tokenDao.insert(db, token, user._id);
  return { token, user: publicUser(user) };
}

module.exports = loginAbl;
