const { AppError } = require("../../errors");
const settingsDao = require("../../dao/settings-dao");
const { normalizeSettings } = require("./normalize");

function assertStaff(user) {
  if (!user || (user.role !== "admin" && user.role !== "trainer")) {
    throw new AppError(403, "forbidden", "Only an administrator or a trainer can change gym settings.");
  }
}

async function setAbl(db, user, body) {
  assertStaff(user);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new AppError(400, "invalidDtoIn", "Body must be a JSON object.");
  }
  const current = await settingsDao.get(db);
  const next = normalizeSettings({
    themeId: body.themeId === undefined ? current.themeId : body.themeId,
    radius: body.radius === undefined ? current.radius : body.radius,
    defaultRoom: body.defaultRoom === undefined ? current.defaultRoom : body.defaultRoom,
    defaultCapacity: body.defaultCapacity === undefined ? current.defaultCapacity : body.defaultCapacity,
    passesEnabled: body.passesEnabled === undefined ? current.passesEnabled : body.passesEnabled,
    appTitle: body.appTitle === undefined ? current.appTitle : body.appTitle,
    weekTemplate: body.weekTemplate === undefined ? current.weekTemplate : body.weekTemplate,
  });
  return settingsDao.save(db, next);
}

module.exports = setAbl;
