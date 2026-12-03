const { unwrap } = require("./result");

const PACK = 10;

function collection(db) {
  return db.collection("passes");
}

function findByUser(db, userId) {
  return collection(db).findOne({ _id: userId });
}

function findByUsers(db, userIds) {
  if (userIds.length === 0) return Promise.resolve([]);
  return collection(db)
    .find({ _id: { $in: userIds } })
    .toArray();
}

function addPack(db, userId) {
  return collection(db)
    .findOneAndUpdate(
      { _id: userId },
      { $inc: { remaining: PACK, issued: PACK }, $setOnInsert: { userId } },
      { upsert: true, returnDocument: "after" },
    )
    .then((result) => unwrap(result));
}

function takeOne(db, userId) {
  return collection(db)
    .findOneAndUpdate({ _id: userId, remaining: { $gte: 1 } }, { $inc: { remaining: -1 } }, { returnDocument: "after" })
    .then((result) => unwrap(result));
}

function refundOne(db, userId) {
  return collection(db)
    .findOneAndUpdate({ _id: userId }, { $inc: { remaining: 1 } }, { returnDocument: "after" })
    .then((result) => unwrap(result));
}

async function revokePack(db, userId) {
  const pass = unwrap(
    await collection(db).findOneAndUpdate(
      { _id: userId, remaining: { $gte: PACK } },
      { $inc: { remaining: -PACK, issued: -PACK } },
      { returnDocument: "after" },
    ),
  );
  if (!pass) return null;
  if (pass.issued <= 0) {
    await collection(db).deleteOne({ _id: userId });
    return { ...pass, remaining: 0, issued: 0, removed: true };
  }
  return pass;
}

async function refundVisit(db, participation) {
  if (!participation || participation.paidBy !== "pass") return null;
  return refundOne(db, participation.userId);
}

module.exports = { PACK, findByUser, findByUsers, addPack, takeOne, refundOne, refundVisit, revokePack };
