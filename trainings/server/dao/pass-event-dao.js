const { randomBytes } = require("node:crypto");

function collection(db) {
  return db.collection("passEvents");
}

async function insert(db, event) {
  const doc = {
    _id: "pe-" + Date.now().toString(36) + "-" + randomBytes(3).toString("hex"),
    userId: event.userId,
    type: event.type,
    delta: event.delta,
    remainingAfter: event.remainingAfter,
    sessionId: event.sessionId || null,
    sessionName: event.sessionName || null,
    sessionStart: event.sessionStart || null,
    createdAt: new Date().toISOString(),
  };
  await collection(db).insertOne(doc);
  return doc;
}

function listByUser(db, userId) {
  return collection(db).find({ userId }).sort({ createdAt: -1, _id: -1 }).toArray();
}

function countByUser(db, userId) {
  return collection(db).countDocuments({ userId });
}

function deleteAll(db) {
  return collection(db).deleteMany({});
}

module.exports = { insert, listByUser, countByUser, deleteAll };
