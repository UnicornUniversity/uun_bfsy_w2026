const { assertAttendanceOpen, seesRoster } = require("../access");
const participationDao = require("../../dao/participation-dao");
const sessionDao = require("../../dao/session-dao");
const { AppError } = require("../../errors");
const removeRecord = require("./remove-record");

async function deleteAbl(db, user, id) {
  const item = await participationDao.findById(db, id);
  if (!item) throw new AppError(404, "notFound", "Participation was not found.");
  const session = await sessionDao.findById(db, item.sessionId);
  if (session) assertAttendanceOpen(user, session);
  const allowed = user.role === "admin" || item.userId === user._id || (seesRoster(user, session) && user.role === "trainer");
  if (!allowed) throw new AppError(403, "forbidden", "You cannot remove this participation.");
  await removeRecord(db, item, session);
}

module.exports = deleteAbl;
