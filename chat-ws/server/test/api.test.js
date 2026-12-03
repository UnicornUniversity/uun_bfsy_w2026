const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const { createStore } = require("../store");
const { start } = require("../server");

function tempStore() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "chat-ws-"));
  return createStore(path.join(dir, "messages.json"));
}

function close(server) {
  return new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
}

test("lists the names and the messages already in the room", async () => {
  const store = tempStore();
  await store.append({ author: "Anna", text: "Ahoj" });
  const ctx = await start({ store, port: 0 });
  try {
    const users = await fetch(ctx.url + "/api/users");
    assert.equal(users.status, 200);
    assert.deepEqual(await users.json(), ["Anna", "Eva", "Petr"]);
    const listed = await fetch(ctx.url + "/api/messages");
    assert.equal(listed.status, 200);
    assert.deepEqual(
      (await listed.json()).map((message) => message.text),
      ["Ahoj"],
    );
  } finally {
    await close(ctx.server);
  }
});
