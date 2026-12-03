const userDao = require("./user-dao");

function collection(db) {
  return db.collection("tokens");
}

function insert(db, token, userId) {
  return collection(db).insertOne({
    _id: token,
    userId,
    createdAt: new Date().toISOString(),
  });
}

function remove(db, token) {
  return collection(db).deleteOne({ _id: token });
}

async function findUser(db, token) {
  const row = await collection(db).findOne({ _id: token });
  if (!row) return null;
  return userDao.findById(db, row.userId);
}

module.exports = { insert, remove, findUser };
