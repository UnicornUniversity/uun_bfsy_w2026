const { assertAttendanceOpen, assertNotTrainer } = require("../access");
const { readGuestCount } = require("../participation/add-participation");
const participationDao = require("../../dao/participation-dao");
const sessionDao = require("../../dao/session-dao");
const { toSessionDto } = require("../../domain");
const { AppError } = require("../../errors");

async function guestsAbl(db, user, sessionId, body) {
  const guestCount = readGuestCount(body && body.guestCount);
  const session = await sessionDao.findById(db, sessionId);
  if (!session) throw new AppError(404, "notFound", "Training was not found.");
  assertAttendanceOpen(user, session);
  assertNotTrainer(user, session);
  const existing = await participationDao.findBySessionAndUser(db, sessionId, user._id);
  if (!existing) throw new AppError(409, "notConfirmed", "You are not confirmed for this training.");

  const current = existing.guestCount || 0;
  const payment = existing.paidBy || null;
  if (current === guestCount) return toSessionDto(session, new Set([sessionId]), current, payment);

  const delta = guestCount - current;
  if (delta > 0) {
    const reserved = await sessionDao.reserveSpot(db, sessionId, delta);
    if (!reserved) throw new AppError(409, "full", "There is not enough room for you and your guests.");
    const updated = await participationDao.setGuestCount(db, existing._id, user._id, current, guestCount);
    if (!updated) {
      await sessionDao.releaseSpot(db, sessionId, delta);
      throw new AppError(409, "conflict", "The guest count changed. Try again.");
    }
  } else {
    const updated = await participationDao.setGuestCount(db, existing._id, user._id, current, guestCount);
    if (!updated) throw new AppError(409, "conflict", "The guest count changed. Try again.");
    const released = await sessionDao.releaseSpot(db, sessionId, -delta);
    if (!released) {
      await participationDao.setGuestCount(db, existing._id, user._id, guestCount, current);
      throw new AppError(409, "full", "There is not enough room for you and your guests.");
    }
  }

  const fresh = await sessionDao.findById(db, sessionId);
  return toSessionDto(fresh, new Set([sessionId]), guestCount, payment);
}

module.exports = guestsAbl;
