const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const { WebSocket } = require("ws");
const { createStore } = require("../store");
const { start } = require("../server");

const ORIGIN = "http://127.0.0.1:5181";

function tempStore() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "chat-ws-"));
  return createStore(path.join(dir, "messages.json"));
}

function close(server) {
  return new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
    // Drop idle HTTP keep-alive sockets so close() cannot wait on them.
    server.closeAllConnections();
  });
}

// Release a client socket and wait until it is really gone, so the server
// has no open connection left when it is closed.
function release(ws) {
  return new Promise((resolve) => {
    if (ws.readyState === WebSocket.CLOSED) {
      resolve();
      return;
    }
    ws.once("close", resolve);
    ws.terminate();
  });
}

function openSocket(url, origin) {
  const ws = new WebSocket(url, { headers: { origin } });
  return new Promise((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      ws.terminate();
      reject(Object.assign(new Error("WebSocket open timed out"), { refused: false }));
    }, 2000);
    const refuse = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      ws.terminate();
      reject(Object.assign(new Error("upgrade refused"), { refused: true }));
    };
    ws.once("open", () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(ws);
    });
    ws.once("unexpected-response", refuse);
    ws.once("error", refuse);
  });
}

function nextPayload(ws) {
  return new Promise((resolve, reject) => {
    ws.once("message", (data) => resolve(JSON.parse(data.toString())));
    ws.once("error", reject);
  });
}

test("replays after the cursor and then pushes the next post", async () => {
  const store = tempStore();
  await store.append({ author: "Anna", text: "první" });
  const ctx = await start({ store, port: 0 });
  const ws = new WebSocket(ctx.url.replace("http", "ws") + "/api/stream?after=0", {
    headers: { origin: ORIGIN },
  });
  try {
    await new Promise((resolve, reject) => {
      ws.once("open", resolve);
      ws.once("error", reject);
    });
    const first = await nextPayload(ws);
    assert.equal(first.type, "message");
    assert.equal(first.message.id, 1);
    assert.equal(first.message.text, "první");
    ws.send("tohle se neukládá");
    const posted = await fetch(ctx.url + "/api/messages", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ author: "Eva", text: "druhá" }),
    });
    assert.equal(posted.status, 201);
    const second = await nextPayload(ws);
    assert.equal(second.message.id, 2);
    assert.equal(second.message.text, "druhá");
    assert.deepEqual(
      (await store.list()).map((message) => message.text),
      ["první", "druhá"],
    );
  } finally {
    await release(ws);
    await close(ctx.server);
  }
});

test("a foreign origin is refused and a plain GET is 400", async () => {
  const ctx = await start({ store: tempStore(), port: 0 });
  try {
    const plain = await fetch(ctx.url + "/api/stream");
    assert.equal(plain.status, 400);
    assert.equal((await plain.json()).error, "invalid");
    await assert.rejects(
      () => openSocket(ctx.url.replace("http", "ws") + "/api/stream?after=0", "http://evil.example"),
      (error) => error.refused === true,
    );
  } finally {
    await close(ctx.server);
  }
});
