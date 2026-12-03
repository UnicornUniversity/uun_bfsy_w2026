const { unwrap } = require("./result");

function collection(db) {
  return db.collection("sessions");
}

function findById(db, id) {
  return collection(db).findOne({ _id: id });
}

function findByIds(db, ids) {
  if (ids.length === 0) return Promise.resolve([]);
  return collection(db).find({ _id: { $in: ids } }).toArray();
}

function listSorted(db) {
  return collection(db).find({}).sort({ start: 1 }).toArray();
}

function listIdsByTrainer(db, trainerId) {
  return collection(db)
    .find({ trainerId }, { projection: { _id: 1 } })
    .toArray()
    .then((rows) => rows.map((row) => row._id));
}

function insertMany(db, sessions) {
  if (sessions.length === 0) return Promise.resolve();
  return collection(db).insertMany(sessions);
}

function deleteById(db, id) {
  return collection(db).deleteOne({ _id: id });
}

function deleteAll(db) {
  return collection(db).deleteMany({});
}

async function reserveSpot(db, id, spots = 1) {
  const seats = Number(spots);
  const result = await collection(db).findOneAndUpdate(
    {
      _id: id,
      $expr: { $lte: [{ $add: ["$othersCount", "$confirmedCount", seats] }, "$capacity"] },
    },
    { $inc: { confirmedCount: seats } },
    { returnDocument: "after" },
  );
  return unwrap(result);
}

async function releaseSpot(db, id, spots = 1) {
  const seats = Number(spots);
  const result = await collection(db).findOneAndUpdate(
    { _id: id, confirmedCount: { $gte: seats } },
    { $inc: { confirmedCount: -seats } },
    { returnDocument: "after" },
  );
  return unwrap(result);
}

module.exports = {
  findById,
  findByIds,
  listSorted,
  listIdsByTrainer,
  insertMany,
  deleteById,
  deleteAll,
  reserveSpot,
  releaseSpot,
};
