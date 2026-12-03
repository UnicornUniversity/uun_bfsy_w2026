const participationDao = require("../../dao/participation-dao");
const passDao = require("../../dao/pass-dao");
const sessionDao = require("../../dao/session-dao");
const recordEvent = require("./record-event");

const ZONE = "Europe/Prague";

function dayKey(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

async function settleToday(db, userId, now = new Date()) {
  const today = dayKey(now);
  const participations = await participationDao.listByUser(db, userId);
  const doors = participations.filter((item) => item.paidBy === "door");
  if (doors.length === 0) return [];
  const sessions = await sessionDao.findByIds(
    db,
    doors.map((item) => item.sessionId),
  );
  const sessionMap = new Map(sessions.map((session) => [session._id, session]));
  const due = doors
    .map((item) => ({ item, session: sessionMap.get(item.sessionId) }))
    .filter((row) => row.session && dayKey(row.session.start) === today)
    .sort((a, b) => new Date(a.session.start) - new Date(b.session.start));

  const charged = [];
  for (const row of due) {
    const pass = await passDao.takeOne(db, userId);
    if (!pass) break;
    const updated = await participationDao.markPaidByPass(db, row.item._id, userId);
    if (!updated) {
      await passDao.refundOne(db, userId);
      continue;
    }
    await recordEvent(db, {
      userId,
      type: "use",
      delta: -1,
      remainingAfter: pass.remaining,
      session: row.session,
    });
    charged.push(row.session._id);
  }
  return charged;
}

module.exports = settleToday;
