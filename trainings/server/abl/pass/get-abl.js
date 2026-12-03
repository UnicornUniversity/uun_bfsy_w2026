const passDao = require("../../dao/pass-dao");
const userDao = require("../../dao/user-dao");
const { assertCanSeePass } = require("./see-pass");

function toPassDto(userId, pass) {
  return {
    userId,
    remaining: pass ? pass.remaining : 0,
    issued: pass ? pass.issued : 0,
  };
}

async function getAbl(db, user, userId) {
  const subject = await userDao.findById(db, userId);
  assertCanSeePass(user, subject);
  const pass = await passDao.findByUser(db, userId);
  return toPassDto(userId, pass);
}

module.exports = getAbl;
