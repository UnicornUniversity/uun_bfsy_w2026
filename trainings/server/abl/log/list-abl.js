const { assertAdmin } = require("../access");
const logDao = require("../../dao/log-dao");
const { summarize } = require("./summary");

function toItem(doc) {
  return {
    id: doc._id,
    at: doc.at,
    kind: doc.kind,
    name: doc.name,
    userId: doc.userId,
    username: doc.username,
    message: doc.message,
    stack: doc.stack,
    durationMs: doc.durationMs,
  };
}

async function listAbl(db, user) {
  assertAdmin(user);
  const docs = await logDao.list(db);
  return {
    itemList: docs.map(toItem),
    summary: summarize(docs),
  };
}

module.exports = listAbl;
