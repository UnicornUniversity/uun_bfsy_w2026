const { randomBytes, scrypt, timingSafeEqual } = require("node:crypto");
const { promisify } = require("node:util");

const scryptAsync = promisify(scrypt);
const KEY_LENGTH = 32;

async function hashPassword(password, salt = randomBytes(16).toString("hex")) {
  const hash = (await scryptAsync(String(password), salt, KEY_LENGTH)).toString("hex");
  return { salt, hash };
}

let dummyPassword = null;

async function verifyUnknownPassword(password) {
  if (!dummyPassword) dummyPassword = await hashPassword("not-a-user");
  await verifyPassword(password, dummyPassword.salt, dummyPassword.hash);
}

async function verifyPassword(password, salt, hash) {
  const actual = await scryptAsync(String(password), salt, KEY_LENGTH);
  const expected = Buffer.from(hash, "hex");
  if (expected.length !== actual.length) return false;
  return timingSafeEqual(actual, expected);
}

function createToken() {
  return randomBytes(32).toString("hex");
}

function publicUser(user) {
  return {
    id: user._id,
    username: user.username,
    name: user.name,
    role: user.role,
  };
}

module.exports = {
  hashPassword,
  verifyUnknownPassword,
  verifyPassword,
  createToken,
  publicUser,
};
