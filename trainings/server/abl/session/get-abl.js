const participationDao = require("../../dao/participation-dao");
const sessionDao = require("../../dao/session-dao");
const { toSessionDto } = require("../../domain");
const { AppError } = require("../../errors");

async function getAbl(db, user, id) {
  const session = await sessionDao.findById(db, id);
  if (!session) throw new AppError(404, "notFound", "Training was not found.");
  const joined = await participationDao.findBySessionAndUser(db, id, user._id);
  return toSessionDto(
    session,
    new Set(joined ? [session._id] : []),
    joined ? joined.guestCount || 0 : 0,
    joined ? joined.paidBy : null,
  );
}

module.exports = getAbl;
