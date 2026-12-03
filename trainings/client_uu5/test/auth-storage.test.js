import assert from "node:assert/strict";
import test from "node:test";
import { readSession, writeSession } from "../src/auth/storage.js";

test("session storage roundtrips the token and drops a broken value", () => {
  const memory = new Map();
  const storage = {
    getItem: (key) => memory.get(key) || null,
    setItem: (key, value) => memory.set(key, value),
    removeItem: (key) => memory.delete(key),
  };
  assert.equal(readSession(storage), null);
  writeSession(storage, { token: "t", user: { id: "u-admin", role: "admin" } });
  assert.equal(readSession(storage).token, "t");
  storage.setItem("gym-training-uu5-session", "{");
  assert.equal(readSession(storage), null);
});
