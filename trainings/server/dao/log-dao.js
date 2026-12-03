function collection(db) {
  return db.collection("logs");
}

let sequence = 0;

function newId() {
  sequence += 1;
  return "lg-" + String(Date.now()).padStart(16, "0") + "-" + String(sequence).padStart(8, "0");
}

async function insert(db, entry) {
  const doc = { _id: newId(), ...entry };
  await collection(db).insertOne(doc);
  const stale = await collection(db)
    .find({}, { projection: { _id: 1 } })
    .sort({ at: -1, _id: -1 })
    .skip(200)
    .toArray();
  if (stale.length > 0) {
    await collection(db).deleteMany({ _id: { $in: stale.map((row) => row._id) } });
  }
  return doc;
}

function list(db) {
  return collection(db).find({}).sort({ at: -1, _id: -1 }).toArray();
}

function deleteAll(db) {
  return collection(db).deleteMany({});
}

module.exports = { insert, list, deleteAll };
