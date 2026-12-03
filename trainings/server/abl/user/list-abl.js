const { assertAdmin } = require("../access");
const { publicUser } = require("../../auth");
const userDao = require("../../dao/user-dao");

async function listAbl(db, user) {
  assertAdmin(user);
  const users = await userDao.listAll(db);
  users.sort((a, b) => a.name.localeCompare(b.name, "cs"));
  return { itemList: users.map(publicUser) };
}

module.exports = listAbl;
