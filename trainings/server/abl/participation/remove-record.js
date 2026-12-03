const participationDao = require("../../dao/participation-dao");
const passDao = require("../../dao/pass-dao");
const recordEvent = require("../pass/record-event");
const sessionDao = require("../../dao/session-dao");

async function removeRecord(db, item, session) {
  const removed = await participationDao.removeById(db, item._id);
  if (!removed || removed.deletedCount !== 1) return false;
  const refunded = await passDao.refundVisit(db, item);
  if (refunded) {
    await recordEvent(db, {
      userId: item.userId,
      type: "refund",
      delta: 1,
      remainingAfter: refunded.remaining,
      session,
    });
  }
  if (session) await sessionDao.releaseSpot(db, session._id, 1 + (item.guestCount || 0));
  return true;
}

module.exports = removeRecord;
