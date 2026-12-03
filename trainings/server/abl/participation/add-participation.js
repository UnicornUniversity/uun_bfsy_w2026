const { AppError } = require("../../errors");
const participationDao = require("../../dao/participation-dao");
const passDao = require("../../dao/pass-dao");
const sessionDao = require("../../dao/session-dao");
const recordEvent = require("../pass/record-event");
const settingsDao = require("../../dao/settings-dao");

const MAX_GUESTS = 4;

function readGuestCount(value) {
  if (value === undefined || value === null) return 0;
  const guests = typeof value === "number" ? value : typeof value === "string" && /^[0-4]$/.test(value) ? Number(value) : NaN;
  if (!Number.isInteger(guests) || guests < 0 || guests > MAX_GUESTS) {
    throw new AppError(400, "invalidDtoIn", "Guests must be a whole number from 0 to 4.");
  }
  return guests;
}

function seatsFor(guestCount) {
  return 1 + guestCount;
}

async function addParticipation(db, sessionId, userId, guestValue) {
  const guestCount = readGuestCount(guestValue);
  const seats = seatsFor(guestCount);
  const session = await sessionDao.findById(db, sessionId);
  if (!session) throw new AppError(404, "notFound", "Training was not found.");
  if (session.trainerId && session.trainerId === userId) {
    throw new AppError(409, "trainer", "The trainer of this training does not take a place.");
  }
  const existing = await participationDao.findBySessionAndUser(db, sessionId, userId);
  if (existing) {
    throw new AppError(409, "alreadyConfirmed", "You are already confirmed for this training.");
  }

  const reserved = await sessionDao.reserveSpot(db, sessionId, seats);
  if (!reserved) {
    const session = await sessionDao.findById(db, sessionId);
    if (!session) throw new AppError(404, "notFound", "Training was not found.");
    if (seats > 1) throw new AppError(409, "full", "There is not enough room for you and your guests.");
    throw new AppError(409, "full", "This training is full.");
  }

  const settings = await settingsDao.get(db);
  const charged = settings.passesEnabled ? await passDao.takeOne(db, userId) : null;
  const paidBy = charged ? "pass" : settings.passesEnabled ? "door" : "attendance";
  let participation;
  try {
    participation = await participationDao.insert(db, { sessionId, userId, guestCount, paidBy });
  } catch (error) {
    await sessionDao.releaseSpot(db, sessionId, seats);
    if (paidBy === "pass") await passDao.refundVisit(db, { userId, paidBy });
    if (error && error.code === 11000) {
      throw new AppError(409, "alreadyConfirmed", "You are already confirmed for this training.");
    }
    throw error;
  }
  if (paidBy === "pass") {
    const session = await sessionDao.findById(db, sessionId);
    await recordEvent(db, { userId, type: "use", delta: -1, remainingAfter: charged.remaining, session });
  }
  return participation;
}

module.exports = addParticipation;
module.exports.readGuestCount = readGuestCount;
