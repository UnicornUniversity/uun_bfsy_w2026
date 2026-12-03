const { assertAttendanceOpen } = require("../access");
const addParticipation = require("../participation/add-participation");
const sessionDao = require("../../dao/session-dao");
const { toSessionDto } = require("../../domain");
const { AppError } = require("../../errors");

async function confirmAbl(db, user, sessionId, body) {
  const session = await sessionDao.findById(db, sessionId);
  if (!session) throw new AppError(404, "notFound", "Training was not found.");
  assertAttendanceOpen(user, session);
  const participation = await addParticipation(db, sessionId, user._id, body && body.guestCount);
  const fresh = await sessionDao.findById(db, sessionId);
  return toSessionDto(fresh, new Set([sessionId]), participation.guestCount || 0, participation.paidBy || null);
}

module.exports = confirmAbl;
