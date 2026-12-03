const { seesRoster } = require("../access");
const participationDao = require("../../dao/participation-dao");
const sessionDao = require("../../dao/session-dao");
const userDao = require("../../dao/user-dao");
const { AppError } = require("../../errors");
const { participationDto } = require("./participation-dto");

async function getAbl(db, user, id) {
  const item = await participationDao.findById(db, id);
  if (!item) throw new AppError(404, "notFound", "Participation was not found.");
  const session = await sessionDao.findById(db, item.sessionId);
  if (item.userId !== user._id && !seesRoster(user, session)) {
    const mine = await participationDao.findBySessionAndUser(db, item.sessionId, user._id);
    if (!mine) throw new AppError(403, "forbidden", "You cannot see this participation.");
  }
  const person = await userDao.findById(db, item.userId);
  return participationDto(item, person, session);
}

module.exports = getAbl;
