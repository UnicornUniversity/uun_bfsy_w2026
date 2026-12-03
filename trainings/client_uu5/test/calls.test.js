import assert from "node:assert/strict";
import test from "node:test";
import { isUnauthorized, listSessions, request } from "../src/calls.js";

test("request sends the bearer token and parses json", async () => {
  const seen = [];
  const fetchImpl = async (path, options) => {
    seen.push({ path, options });
    return { ok: true, status: 200, text: async () => JSON.stringify({ itemList: [] }) };
  };
  const data = await request("/api/sessions", { token: "t" }, fetchImpl);
  assert.deepEqual(data, { itemList: [] });
  assert.equal(seen[0].options.headers.authorization, "Bearer t");
});

test("request maps a failed body onto status and code", async () => {
  const fetchImpl = async () => ({
    ok: false,
    status: 409,
    text: async () => JSON.stringify({ message: "The trainer of this training does not take a place.", error: "trainer" }),
  });
  await assert.rejects(request("/api/sessions/s/confirm", { method: "POST", token: "t", body: {} }, fetchImpl), (error) => {
    assert.equal(error.status, 409);
    assert.equal(error.code, "trainer");
    return true;
  });
});

test("request maps a network failure", async () => {
  const fetchImpl = async () => {
    throw new Error("offline");
  };
  await assert.rejects(request("/api/sessions", {}, fetchImpl), (error) => {
    assert.equal(error.status, 0);
    assert.equal(error.code, "network");
    return true;
  });
});

test("listSessions adds past=true only when asked", async () => {
  const paths = [];
  const fetchImpl = async (path) => {
    paths.push(path);
    return { ok: true, status: 200, text: async () => "{}" };
  };
  await listSessions("t", {}, fetchImpl);
  await listSessions("t", { past: true }, fetchImpl);
  assert.equal(paths[0], "/api/sessions");
  assert.equal(paths[1], "/api/sessions?past=true");
});

test("isUnauthorized is only status 401", () => {
  assert.equal(isUnauthorized({ status: 401 }), true);
  assert.equal(isUnauthorized({ status: 403 }), false);
});
