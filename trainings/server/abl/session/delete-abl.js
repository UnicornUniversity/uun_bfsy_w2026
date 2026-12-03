const { assertAdmin } = require("../access");
const participationDao = require("../../dao/participation-dao");
const removeRecord = require("../participation/remove-record");
const sessionDao = require("../../dao/session-dao");
const { AppError } = require("../../errors");

async function deleteAbl(db, user, id) {
  assertAdmin(user);
  const session = await sessionDao.findById(db, id);
  if (!session) throw new AppError(404, "notFound", "Training was not found.");
  const people = await participationDao.listBySession(db, id);
  for (const item of people) {
    await removeRecord(db, item, session);
  }
  await participationDao.deleteBySession(db, id);
  const result = await sessionDao.deleteById(db, id);
  if (!result || result.deletedCount !== 1) {
    throw new AppError(404, "notFound", "Training was not found.");
  }
}

module.exports = deleteAbl;
