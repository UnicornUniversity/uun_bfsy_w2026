const { publicUser } = require("../../auth");

function meAbl(user) {
  return { user: publicUser(user) };
}

module.exports = meAbl;
