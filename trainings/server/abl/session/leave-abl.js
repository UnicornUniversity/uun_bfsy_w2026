const { assertAttendanceOpen } = require("../access");
const participationDao = require("../../dao/participation-dao");
const passDao = require("../../dao/pass-dao");
const recordEvent = require("../pass/record-event");
const sessionDao = require("../../dao/session-dao");
const { toSessionDto } = require("../../domain");
const { AppError } = require("../../errors");

async function leaveAbl(db, user, sessionId) {
  const session = await sessionDao.findById(db, sessionId);
  if (!session) throw new AppError(404, "notFound", "Training was not found.");
  assertAttendanceOpen(user, session);
  const removed = await participationDao.removeBySessionAndUser(db, sessionId, user._id);
  if (!removed) {
    throw new AppError(409, "notConfirmed", "You are not confirmed for this training.");
  }
  const refunded = await passDao.refundVisit(db, removed);
  if (refunded) {
    await recordEvent(db, { userId: user._id, type: "refund", delta: 1, remainingAfter: refunded.remaining, session });
  }
  const seats = 1 + (removed.guestCount || 0);
  const updated = await sessionDao.releaseSpot(db, sessionId, seats);
  const current = updated || { ...session, confirmedCount: Math.max(0, session.confirmedCount - seats) };
  return toSessionDto(current, new Set());
}

module.exports = leaveAbl;
