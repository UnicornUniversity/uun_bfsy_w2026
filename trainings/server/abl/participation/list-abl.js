const { seesRoster } = require("../access");
const participationDao = require("../../dao/participation-dao");
const passDao = require("../../dao/pass-dao");
const sessionDao = require("../../dao/session-dao");
const userDao = require("../../dao/user-dao");
const { AppError } = require("../../errors");
const { participationDto } = require("./participation-dto");

async function listAbl(db, user, query) {
  const sessionId = typeof query.sessionId === "string" ? query.sessionId : "";
  const userId = typeof query.userId === "string" ? query.userId : "";
  if (userId && user.role === "member" && userId !== user._id) {
    throw new AppError(403, "forbidden", "You can only list your own participations.");
  }

  let items;
  if (sessionId) {
    const session = await sessionDao.findById(db, sessionId);
    if (!session) throw new AppError(404, "notFound", "Training was not found.");
    items = await participationDao.listBySession(db, sessionId);
    const joined = items.some((item) => item.userId === user._id);
    if (!seesRoster(user, session) && !joined && user.role !== "member") items = [];
  } else if (user.role === "trainer") {
    const ownSessionIds = await sessionDao.listIdsByTrainer(db, user._id);
    items = await participationDao.listBySessions(db, ownSessionIds);
  } else if (user.role !== "admin") {
    items = await participationDao.listByUser(db, user._id);
  } else {
    items = await participationDao.listAll(db);
  }

  if (userId) items = items.filter((item) => item.userId === userId);

  const sessionIds = [...new Set(items.map((item) => item.sessionId))];
  const userIds = [...new Set(items.map((item) => item.userId))];
  const [sessions, users, passes] = await Promise.all([
    sessionDao.findByIds(db, sessionIds),
    userDao.findByIds(db, userIds),
    user.role === "admin" || user.role === "trainer" ? passDao.findByUsers(db, userIds) : Promise.resolve([]),
  ]);
  const sessionMap = new Map(sessions.map((session) => [session._id, session]));
  const userMap = new Map(users.map((person) => [person._id, person]));
  const passMap = new Map(passes.map((pass) => [pass._id, pass]));

  items.sort((a, b) => {
    const startA = sessionMap.get(a.sessionId)?.start || "";
    const startB = sessionMap.get(b.sessionId)?.start || "";
    if (startA !== startB) return new Date(startA) - new Date(startB);
    const nameA = userMap.get(a.userId)?.name || "";
    const nameB = userMap.get(b.userId)?.name || "";
    return nameA.localeCompare(nameB);
  });

  return {
    itemList: items.map((item) =>
      participationDto(
        item,
        userMap.get(item.userId),
        sessionMap.get(item.sessionId),
        user.role === "admin" || user.role === "trainer" ? passMap.get(item.userId) || null : undefined,
      ),
    ),
  };
}

module.exports = listAbl;
