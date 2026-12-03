const { AppError } = require("../errors");

function assertAdmin(user) {
  if (user.role !== "admin") {
    throw new AppError(403, "forbidden", "Only an administrator can do this.");
  }
}

function assertPassEditor(user) {
  if (user.role !== "admin" && user.role !== "trainer") {
    throw new AppError(403, "forbidden", "Only an administrator or a trainer can change a pass.");
  }
}

function seesRoster(user, session) {
  if (user.role === "admin") return true;
  return user.role === "trainer" && Boolean(session) && session.trainerId === user._id;
}

function sessionStartMs(session) {
  return new Date(session.start).getTime();
}

function assertNotTrainer(user, session) {
  if (session && session.trainerId && session.trainerId === user._id) {
    throw new AppError(409, "trainer", "The trainer of this training does not take a place.");
  }
}

function assertAttendanceOpen(user, session) {
  if (!session) throw new AppError(404, "notFound", "Training was not found.");
  if (user.role === "admin") return;
  if (sessionStartMs(session) < Date.now()) {
    throw new AppError(409, "past", "This training has already started.");
  }
}

function listedSession(session, includePast, now = Date.now()) {
  const start = sessionStartMs(session);
  if (Number.isNaN(start)) return false;
  if (!includePast && start < now) return false;
  return true;
}

module.exports = { assertAdmin, assertPassEditor, seesRoster, assertNotTrainer, assertAttendanceOpen, listedSession };
