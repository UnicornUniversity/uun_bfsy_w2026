const addParticipation = require("../participation/add-participation");
const removeRecord = require("../participation/remove-record");
const participationDao = require("../../dao/participation-dao");
const sessionDao = require("../../dao/session-dao");
const userDao = require("../../dao/user-dao");
const { AppError } = require("../../errors");
const { buildRoster, canManageAttendance } = require("./roster");

async function setAttendanceAbl(db, user, sessionId, body) {
  const userId = body && body.userId;
  const going = body && body.going;
  if (typeof userId !== "string" || userId.length === 0 || typeof going !== "boolean") {
    throw new AppError(400, "invalidDtoIn", "Attendance needs a member and going true or false.");
  }
  const session = await sessionDao.findById(db, sessionId);
  if (!session) throw new AppError(404, "notFound", "Training was not found.");
  if (!canManageAttendance(user, session)) {
    throw new AppError(403, "forbidden", "You cannot change attendance for this training.");
  }
  const person = await userDao.findById(db, userId);
  if (!person) throw new AppError(404, "notFound", "Member was not found.");
  if (session.trainerId && person._id === session.trainerId) {
    throw new AppError(409, "trainer", "The trainer of this training does not take a place.");
  }
  const existing = await participationDao.findBySessionAndUser(db, session._id, person._id);
  if (person.role !== "member" && !existing) {
    throw new AppError(400, "invalidDtoIn", "Attendance can be changed for a member.");
  }

  if (going) {
    if (!existing) await addParticipation(db, session._id, person._id, 0);
  } else if (existing) {
    await removeRecord(db, existing, session);
  }

  const fresh = await sessionDao.findById(db, session._id);
  return buildRoster(db, user, fresh);
}

module.exports = setAttendanceAbl;
