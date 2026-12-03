const { normalizeSettings } = require("../abl/settings/normalize");

function collection(db) {
  return db.collection("settings");
}

async function get(db) {
  const doc = await collection(db).findOne({ _id: "gym" });
  return normalizeSettings(doc || {});
}

async function save(db, value) {
  const next = normalizeSettings(value);
  await collection(db).updateOne({ _id: "gym" }, { $set: next }, { upsert: true });
  return next;
}

module.exports = { get, save };
