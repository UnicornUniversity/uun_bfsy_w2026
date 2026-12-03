const { publicUser } = require("../../auth");
const userDao = require("../../dao/user-dao");

async function listAbl(db) {
  const trainers = await userDao.listByRole(db, "trainer");
  trainers.sort((a, b) => a.name.localeCompare(b.name, "cs"));
  return { itemList: trainers.map(publicUser) };
}

module.exports = listAbl;
