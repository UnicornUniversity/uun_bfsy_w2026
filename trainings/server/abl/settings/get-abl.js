const settingsDao = require("../../dao/settings-dao");

function getAbl(db) {
  return settingsDao.get(db);
}

module.exports = getAbl;
