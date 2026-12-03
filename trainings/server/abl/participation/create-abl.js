const { assertAttendanceOpen } = require("../access");
const addParticipation = require("./add-participation");
const sessionDao = require("../../dao/session-dao");
const userDao = require("../../dao/user-dao");
const { AppError } = require("../../errors");
const { participationDto } = require("./participation-dto");

async function createAbl(db, user, body) {
  if (!body || typeof body.sessionId !== "string" || !body.sessionId) {
    throw new AppError(400, "invalidDtoIn", "sessionId is required.");
  }
  const session = await sessionDao.findById(db, body.sessionId);
  if (!session) throw new AppError(404, "notFound", "Training was not found.");
  assertAttendanceOpen(user, session);
  const participation = await addParticipation(db, body.sessionId, user._id, body.guestCount);
  const [fresh, person] = await Promise.all([
    sessionDao.findById(db, participation.sessionId),
    userDao.findById(db, participation.userId),
  ]);
  return participationDto(participation, person, fresh);
}

module.exports = createAbl;
