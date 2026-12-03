const { randomBytes } = require("node:crypto");
const { unwrap } = require("./result");

function collection(db) {
  return db.collection("participations");
}

function findById(db, id) {
  return collection(db).findOne({ _id: id });
}

function findBySessionAndUser(db, sessionId, userId) {
  return collection(db).findOne({ sessionId, userId });
}

function listBySession(db, sessionId) {
  return collection(db).find({ sessionId }).toArray();
}

function listBySessions(db, sessionIds) {
  if (sessionIds.length === 0) return Promise.resolve([]);
  return collection(db).find({ sessionId: { $in: sessionIds } }).toArray();
}

function listByUser(db, userId) {
  return collection(db).find({ userId }).toArray();
}

function listAll(db) {
  return collection(db).find({}).toArray();
}

async function insert(db, { sessionId, userId, guestCount, paidBy }) {
  const participation = {
    _id: "p-" + Date.now().toString(36) + "-" + randomBytes(3).toString("hex"),
    sessionId,
    userId,
    guestCount: guestCount || 0,
    paidBy: paidBy === "pass" ? "pass" : "door",
    createdAt: new Date().toISOString(),
  };
  await collection(db).insertOne(participation);
  return participation;
}

function insertMany(db, participations) {
  if (participations.length === 0) return Promise.resolve();
  return collection(db).insertMany(participations);
}

function setGuestCount(db, id, userId, fromCount, guestCount) {
  const countMatch =
    fromCount === 0 ? { $or: [{ guestCount: 0 }, { guestCount: { $exists: false } }] } : { guestCount: fromCount };
  return collection(db)
    .findOneAndUpdate({ _id: id, userId, ...countMatch }, { $set: { guestCount } }, { returnDocument: "after" })
    .then((result) => unwrap(result));
}

function markPaidByPass(db, id, userId) {
  return collection(db)
    .findOneAndUpdate({ _id: id, userId, paidBy: "door" }, { $set: { paidBy: "pass" } }, { returnDocument: "after" })
    .then((result) => unwrap(result));
}

function removeById(db, id) {
  return collection(db).deleteOne({ _id: id });
}

function removeBySessionAndUser(db, sessionId, userId) {
  return collection(db).findOneAndDelete({ sessionId, userId }).then((result) => unwrap(result));
}

function deleteBySession(db, sessionId) {
  return collection(db).deleteMany({ sessionId });
}

function deleteAll(db) {
  return collection(db).deleteMany({});
}

module.exports = {
  findById,
  findBySessionAndUser,
  listBySession,
  listBySessions,
  listByUser,
  listAll,
  insert,
  insertMany,
  setGuestCount,
  markPaidByPass,
  removeById,
  removeBySessionAndUser,
  deleteBySession,
  deleteAll,
};
