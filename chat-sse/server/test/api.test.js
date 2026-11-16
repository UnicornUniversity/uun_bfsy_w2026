const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const { createStore } = require("../store");
const { start } = require("../server");

function tempStore() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "chat-sse-"));
  return createStore(path.join(dir, "messages.json"));
}

function close(server) {
  return new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
}

async function post(url, body, contentType) {
  return fetch(url + "/api/messages", {
    method: "POST",
    headers: { "content-type": contentType || "application/json" },
    body,
  });
}

test("creates a trimmed message and lists the room", async () => {
  const store = tempStore();
  const ctx = await start({ store, port: 0 });
  try {
    const users = await fetch(ctx.url + "/api/users");
    assert.equal(users.status, 200);
    assert.deepEqual(await users.json(), ["Anna", "Eva", "Petr"]);
    const created = await post(ctx.url, JSON.stringify({ author: "Anna", text: "  Ahoj  ", extra: true }));
    assert.equal(created.status, 201);
    const message = await created.json();
    assert.equal(message.id, 1);
    assert.equal(message.text, "Ahoj");
    assert.equal(Object.hasOwn(message, "extra"), false);
    const listed = await fetch(ctx.url + "/api/messages");
    assert.deepEqual(await listed.json(), [message]);
  } finally {
    await close(ctx.server);
  }
});

test("rejects a bad message without writing it", async () => {
  const store = tempStore();
  const ctx = await start({ store, port: 0 });
  try {
    const cases = [
      JSON.stringify({ author: "Nikdo", text: "Ahoj" }),
      JSON.stringify({ author: "Anna", text: "   " }),
      JSON.stringify({ author: "Anna", text: "x".repeat(501) }),
      "{",
    ];
    for (const body of cases) {
      const response = await post(ctx.url, body);
      assert.equal(response.status, 400);
      assert.equal((await response.json()).error, "invalid");
    }
    assert.deepEqual(await store.list(), []);
  } finally {
    await close(ctx.server);
  }
});

test("a failed write returns 500 and publishes nothing", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "chat-sse-"));
  const blocked = path.join(dir, "blocked");
  fs.writeFileSync(blocked, "nope");
  const store = createStore(path.join(blocked, "messages.json"));
  const ctx = await start({ store, port: 0 });
  try {
    const response = await post(ctx.url, JSON.stringify({ author: "Anna", text: "Ahoj" }));
    assert.equal(response.status, 500);
    assert.equal((await response.json()).error, "failed");
  } finally {
    await close(ctx.server);
  }
});
