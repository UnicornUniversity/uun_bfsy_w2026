function collection(db) {
  return db.collection("users");
}

function findById(db, id) {
  return collection(db).findOne({ _id: id });
}

function findByUsername(db, username) {
  return collection(db).findOne({ username });
}

function findTrainerByName(db, name) {
  return collection(db).findOne({ role: "trainer", name });
}

function listByRole(db, role) {
  return collection(db).find({ role }).toArray();
}

function listAll(db) {
  return collection(db).find({}).toArray();
}

function findByIds(db, ids) {
  if (ids.length === 0) return Promise.resolve([]);
  return collection(db).find({ _id: { $in: ids } }).toArray();
}

function insertMany(db, users) {
  if (users.length === 0) return Promise.resolve();
  return collection(db).insertMany(users);
}

module.exports = {
  findById,
  findByUsername,
  findTrainerByName,
  listByRole,
  listAll,
  findByIds,
  insertMany,
};
