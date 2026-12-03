const { seesRoster } = require("../access");
const participationDao = require("../../dao/participation-dao");
const userDao = require("../../dao/user-dao");

function canManageAttendance(user, session, now = Date.now()) {
  if (!seesRoster(user, session)) return false;
  if (user.role === "admin") return true;
  return new Date(session.start).getTime() >= now;
}

function takenOf(session) {
  return (Number(session.othersCount) || 0) + (Number(session.confirmedCount) || 0);
}

async function buildRoster(db, user, session) {
  const includesAllMembers = seesRoster(user, session);
  const [members, participations] = await Promise.all([
    includesAllMembers ? userDao.listByRole(db, "member") : Promise.resolve([]),
    participationDao.listBySession(db, session._id),
  ]);

  const byId = new Map();
  for (const member of members) byId.set(member._id, member);
  const missing = participations.filter((item) => !byId.has(item.userId)).map((item) => item.userId);
  if (missing.length > 0) {
    const extras = await userDao.findByIds(db, missing);
    for (const extra of extras) byId.set(extra._id, extra);
  }

  const participationByUser = new Map(participations.map((item) => [item.userId, item]));
  const itemList = [];
  for (const person of byId.values()) {
    if (session.trainerId && person._id === session.trainerId) continue;
    const participation = participationByUser.get(person._id);
    const going = Boolean(participation);
    if (!includesAllMembers && !going) continue;
    itemList.push({
      userId: person._id,
      name: person.name,
      going,
      guestCount: participation ? participation.guestCount || 0 : 0,
    });
  }
  itemList.sort((a, b) => {
    if (a.going !== b.going) return a.going ? -1 : 1;
    return a.name.localeCompare(b.name, "cs");
  });

  const taken = takenOf(session);
  const capacity = Number(session.capacity) || 0;
  return {
    includesAllMembers,
    canManage: canManageAttendance(user, session),
    taken,
    capacity,
    free: Math.max(0, capacity - taken),
    itemList,
  };
}

module.exports = {
  buildRoster,
  canManageAttendance,
};
