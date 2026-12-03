const { assertAdmin } = require("../access");
const { resetDatabase } = require("../../seed");

async function resetAbl(db, user) {
  assertAdmin(user);
  await resetDatabase(db);
}

module.exports = resetAbl;
