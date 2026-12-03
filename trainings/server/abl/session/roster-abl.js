const { seesRoster } = require("../access");
const participationDao = require("../../dao/participation-dao");
const sessionDao = require("../../dao/session-dao");
const { AppError } = require("../../errors");
const { buildRoster } = require("./roster");

async function rosterAbl(db, user, sessionId) {
  const session = await sessionDao.findById(db, sessionId);
  if (!session) throw new AppError(404, "notFound", "Training was not found.");
  if (!seesRoster(user, session) && user.role !== "member") {
    const joined = await participationDao.findBySessionAndUser(db, session._id, user._id);
    if (!joined) throw new AppError(403, "forbidden", "You cannot see attendance for this training.");
  }
  return buildRoster(db, user, session);
}

module.exports = rosterAbl;
