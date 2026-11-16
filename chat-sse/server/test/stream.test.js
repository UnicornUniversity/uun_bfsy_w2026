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

async function readEvents(response, count) {
  if (!response._sse) {
    response._sse = {
      reader: response.body.getReader(),
      decoder: new TextDecoder(),
      buffer: "",
    };
  }
  const state = response._sse;
  const events = [];
  while (events.length < count) {
    const chunk = await state.reader.read();
    if (chunk.done) break;
    state.buffer += state.decoder.decode(chunk.value, { stream: true });
    let split = state.buffer.indexOf("\n\n");
    while (split !== -1) {
      const raw = state.buffer.slice(0, split);
      state.buffer = state.buffer.slice(split + 2);
      if (!raw.startsWith(":")) events.push(raw);
      split = state.buffer.indexOf("\n\n");
    }
  }
  return events;
}

test("replays after the cursor and then pushes the next post", async () => {
  const store = tempStore();
  await store.append({ author: "Anna", text: "první" });
  const ctx = await start({ store, port: 0 });
  const controller = new AbortController();
  try {
    const response = await fetch(ctx.url + "/api/stream?after=0", { signal: controller.signal });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("content-type"), "text/event-stream; charset=utf-8");
    assert.equal(response.headers.get("access-control-allow-origin"), "http://127.0.0.1:5180");
    const first = await readEvents(response, 1);
    assert.match(first[0], /^id: 1\nevent: message\ndata: /);
    assert.equal(JSON.parse(first[0].split("data: ")[1]).text, "první");
    const posted = await fetch(ctx.url + "/api/messages", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ author: "Eva", text: "druhá" }),
    });
    assert.equal(posted.status, 201);
    const second = await readEvents(response, 1);
    assert.match(second[0], /^id: 2\nevent: message\ndata: /);
    assert.equal(JSON.parse(second[0].split("data: ")[1]).text, "druhá");
  } finally {
    controller.abort();
    await close(ctx.server);
  }
});

test("Last-Event-ID wins over the after query", async () => {
  const store = tempStore();
  await store.append({ author: "Anna", text: "první" });
  await store.append({ author: "Eva", text: "druhá" });
  const ctx = await start({ store, port: 0 });
  const controller = new AbortController();
  try {
    const response = await fetch(ctx.url + "/api/stream?after=0", {
      signal: controller.signal,
      headers: { "last-event-id": "1" },
    });
    const events = await readEvents(response, 1);
    assert.match(events[0], /^id: 2\n/);
    assert.equal(JSON.parse(events[0].split("data: ")[1]).text, "druhá");
  } finally {
    controller.abort();
    await close(ctx.server);
  }
});

test("preflight allows Last-Event-ID from the vite origin", async () => {
  const ctx = await start({ store: tempStore(), port: 0 });
  try {
    const response = await fetch(ctx.url + "/api/stream", {
      method: "OPTIONS",
      headers: {
        origin: "http://127.0.0.1:5180",
        "access-control-request-method": "GET",
        "access-control-request-headers": "last-event-id",
      },
    });
    assert.equal(response.status, 204);
    assert.equal(response.headers.get("access-control-allow-origin"), "http://127.0.0.1:5180");
    assert.match(response.headers.get("access-control-allow-headers"), /last-event-id/i);
  } finally {
    await close(ctx.server);
  }
});
