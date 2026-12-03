const { assertPassEditor } = require("../access");
const passDao = require("../../dao/pass-dao");
const userDao = require("../../dao/user-dao");
const { AppError } = require("../../errors");
const recordEvent = require("./record-event");
const settingsDao = require("../../dao/settings-dao");

async function revokeAbl(db, user, userId) {
  assertPassEditor(user);
  const settings = await settingsDao.get(db);
  if (!settings.passesEnabled) throw new AppError(409, "passesOff", "Passes are turned off.");
  const subject = await userDao.findById(db, userId);
  if (!subject) throw new AppError(404, "notFound", "User was not found.");
  if (subject.role !== "member") throw new AppError(409, "noPass", "This member has no pass to cancel.");
  const current = await passDao.findByUser(db, userId);
  if (!current || current.issued <= 0) throw new AppError(409, "noPass", "This member has no pass to cancel.");
  const pass = await passDao.revokePack(db, userId);
  if (!pass) {
    throw new AppError(
      409,
      "passUsed",
      "This pass has already been used. A pack can be cancelled only while all 10 entries are still unused.",
    );
  }
  await recordEvent(db, { userId, type: "revoke", delta: -passDao.PACK, remainingAfter: pass.remaining });
  if (pass.removed) return { userId, remaining: 0, issued: 0 };
  return { userId, remaining: pass.remaining, issued: pass.issued };
}

module.exports = revokeAbl;
