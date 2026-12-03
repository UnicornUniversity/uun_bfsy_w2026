const { listedSession } = require("../access");
const participationDao = require("../../dao/participation-dao");
const sessionDao = require("../../dao/session-dao");
const { toSessionDto } = require("../../domain");

async function listAbl(db, user, query) {
  const mine = query.mine === "true";
  const includePast = query.past === "true";
  const sessions = await sessionDao.listSorted(db);
  const joined = await participationDao.listByUser(db, user._id);
  const joinedIds = new Set(joined.map((item) => item.sessionId));
  const mineBySession = new Map(joined.map((item) => [item.sessionId, item]));
  return {
    itemList: sessions
      .filter((session) => listedSession(session, includePast) && (mine ? joinedIds.has(session._id) : true))
      .map((session) => {
        const mineRow = mineBySession.get(session._id);
        return toSessionDto(session, joinedIds, mineRow ? mineRow.guestCount || 0 : 0, mineRow ? mineRow.paidBy : null);
      }),
  };
}

module.exports = listAbl;
