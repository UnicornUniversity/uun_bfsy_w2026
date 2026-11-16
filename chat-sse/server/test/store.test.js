const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const { createStore } = require("../store");

function tempStore() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "chat-sse-"));
  return createStore(path.join(dir, "messages.json"));
}

test("missing file starts at id 1", async () => {
  const store = tempStore();
  assert.deepEqual(store.users, ["Anna", "Eva", "Petr"]);
  assert.deepEqual(await store.list(), []);
  const message = await store.append({ author: "Anna", text: "  Ahoj  ", extra: true });
  assert.equal(message.id, 1);
  assert.equal(message.author, "Anna");
  assert.equal(message.text, "Ahoj");
  assert.equal(Object.hasOwn(message, "extra"), false);
  assert.match(message.createdAt, /^\d{4}-\d{2}-\d{2}T/);
  assert.deepEqual(await store.list(), [message]);
});

test("parallel appends keep both messages and both ids", async () => {
  const store = tempStore();
  await Promise.all([
    store.append({ author: "Anna", text: "jedna" }),
    store.append({ author: "Eva", text: "dva" }),
  ]);
  const messages = await store.list();
  assert.deepEqual(messages.map((message) => message.id), [1, 2]);
  assert.deepEqual(messages.map((message) => message.text).sort(), ["dva", "jedna"]);
});

test("invalid messages stay out of the file", async () => {
  const store = tempStore();
  await assert.rejects(() => store.append({ author: "Nikdo", text: "Ahoj" }), (error) => error.status === 400);
  await assert.rejects(() => store.append({ author: "Anna", text: "   " }), (error) => error.status === 400);
  await assert.rejects(() => store.append({ author: "Anna", text: "x".repeat(501) }), (error) => error.status === 400);
  await assert.rejects(() => store.append({ author: "Anna", text: 12 }), (error) => error.status === 400);
  assert.deepEqual(await store.list(), []);
  const accepted = await store.append({ author: "Petr", text: "y".repeat(500) });
  assert.equal(accepted.text.length, 500);
});

test("readAfter runs in the write queue and returns newer ids", async () => {
  const store = tempStore();
  await store.append({ author: "Anna", text: "první" });
  const second = await store.append({ author: "Eva", text: "druhá" });
  const replay = await store.exclusive(({ readAfter }) => readAfter(1));
  assert.deepEqual(replay.map((message) => message.id), [second.id]);
});
