const { assertPassEditor } = require("../access");
const passDao = require("../../dao/pass-dao");
const userDao = require("../../dao/user-dao");
const { AppError } = require("../../errors");
const recordEvent = require("./record-event");
const settleToday = require("./settle-today");
const settingsDao = require("../../dao/settings-dao");

async function addAbl(db, user, body) {
  assertPassEditor(user);
  const settings = await settingsDao.get(db);
  if (!settings.passesEnabled) throw new AppError(409, "passesOff", "Passes are turned off.");
  const userId = body && typeof body.userId === "string" ? body.userId : "";
  if (!userId) throw new AppError(400, "invalidDtoIn", "Choose a user.");
  const subject = await userDao.findById(db, userId);
  if (!subject) throw new AppError(404, "notFound", "User was not found.");
  if (subject.role !== "member") throw new AppError(409, "notMember", "A pass can only be added for a member.");
  const pass = await passDao.addPack(db, userId);
  await recordEvent(db, { userId, type: "issue", delta: passDao.PACK, remainingAfter: pass.remaining });
  await settleToday(db, userId);
  const fresh = await passDao.findByUser(db, userId);
  return { userId, remaining: fresh.remaining, issued: fresh.issued };
}

module.exports = addAbl;
