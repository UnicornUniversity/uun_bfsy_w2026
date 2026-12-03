const tokenDao = require("../../dao/token-dao");

function logoutAbl(db, token) {
  return tokenDao.remove(db, token);
}

module.exports = logoutAbl;
