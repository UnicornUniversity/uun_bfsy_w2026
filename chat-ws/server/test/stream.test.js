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
  let other;
  try {
    await new Promise((resolve, reject) => {
      ws.once("open", resolve);
      ws.once("error", reject);
    });
    const first = await nextPayload(ws);
    assert.equal(first.type, "message");
    assert.equal(first.message.id, 1);
    assert.equal(first.message.text, "první");
    const otherSocket = new WebSocket(ctx.url.replace("http", "ws") + "/api/stream?after=1", {
      headers: { origin: ORIGIN },
    });
    other = otherSocket;
    await new Promise((resolve, reject) => {
      other.once("open", resolve);
      other.once("error", reject);
    });
    ws.send("tohle se neukládá");
    ws.send(JSON.stringify({ type: "message", author: "Eva", text: "  druhá  " }));
    const second = await nextPayload(ws);
    assert.equal(second.type, "message");
    assert.equal(second.message.id, 2);
    assert.equal(second.message.text, "druhá");
    assert.equal(Object.hasOwn(second.message, "extra"), false);
    const pushed = await nextPayload(other);
    assert.equal(pushed.message.id, 2);
    assert.equal(pushed.message.text, "druhá");
    assert.deepEqual(
      (await store.list()).map((message) => message.text),
      ["první", "druhá"],
    );
  } finally {
    if (other) await release(other);
    await release(ws);
    await close(ctx.server);
  }
});

test("a bad socket message is refused and a failed write is not published", async () => {
  const store = tempStore();
  const ctx = await start({ store, port: 0 });
  const ws = new WebSocket(ctx.url.replace("http", "ws") + "/api/stream?after=0", {
    headers: { origin: ORIGIN },
  });
  try {
    await new Promise((resolve, reject) => {
      ws.once("open", resolve);
      ws.once("error", reject);
    });
    for (const body of [
      { type: "message", author: "Nikdo", text: "Ahoj" },
      { type: "message", author: "Anna", text: "   " },
      { type: "message", author: "Anna", text: "x".repeat(501) },
    ]) {
      ws.send(JSON.stringify(body));
      const refused = await nextPayload(ws);
      assert.equal(refused.type, "error");
      assert.equal(refused.error, "invalid");
    }
    assert.deepEqual(await store.list(), []);

    store.append = () => Promise.reject(Object.assign(new Error("nope"), { status: 500 }));
    ws.send(JSON.stringify({ type: "message", author: "Anna", text: "Ahoj" }));
    const failed = await nextPayload(ws);
    assert.equal(failed.type, "error");
    assert.equal(failed.error, "failed");
    assert.deepEqual(await store.list(), []);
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
