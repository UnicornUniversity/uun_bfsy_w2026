const { publicUser } = require("../../auth");
const passDao = require("../../dao/pass-dao");
const userDao = require("../../dao/user-dao");
const { AppError } = require("../../errors");

async function listAbl(db, user) {
  if (user.role !== "admin" && user.role !== "trainer") {
    throw new AppError(403, "forbidden", "You cannot list members.");
  }
  const members = await userDao.listByRole(db, "member");
  const passes = await passDao.findByUsers(
    db,
    members.map((member) => member._id),
  );
  const passMap = new Map(passes.map((pass) => [pass._id, pass]));
  members.sort((a, b) => a.name.localeCompare(b.name, "cs"));
  return {
    itemList: members.map((member) => {
      const pass = passMap.get(member._id);
      return {
        ...publicUser(member),
        remaining: pass ? pass.remaining : 0,
        issued: pass ? pass.issued : 0,
      };
    }),
  };
}

module.exports = listAbl;
