const ORIGIN_HEADER = "Access-Control-Allow-Origin";

function streamAfter(req) {
  const header = req.get("last-event-id");
  if (header !== undefined && /^\d+$/.test(header)) {
    const fromHeader = Number(header);
    if (Number.isSafeInteger(fromHeader)) return fromHeader;
  }
  const query = req.query.after;
  if (typeof query === "string" && /^\d+$/.test(query)) {
    const fromQuery = Number(query);
    if (Number.isSafeInteger(fromQuery)) return fromQuery;
  }
  return 0;
}

function mountStream(app, { store, hub, origin }) {
  app.options("/api/stream", (req, res) => {
    res.set(ORIGIN_HEADER, origin);
    res.set("Access-Control-Allow-Methods", "GET, OPTIONS");
    res.set("Access-Control-Allow-Headers", "Last-Event-ID");
    res.status(204).end();
  });

  app.get("/api/stream", async (req, res) => {
    const afterId = streamAfter(req);
    res.status(200);
    res.set("Content-Type", "text/event-stream; charset=utf-8");
    res.set("Cache-Control", "no-cache");
    res.set("Connection", "keep-alive");
    res.set("X-Accel-Buffering", "no");
    res.set(ORIGIN_HEADER, origin);
    res.flushHeaders();

    let closed = false;
    let timer;
    const subscriber = {
      send(message) {
        res.write("id: " + message.id + "\n");
        res.write("event: message\n");
        res.write("data: " + JSON.stringify(message) + "\n\n");
      },
    };
    const finish = () => {
      if (closed) return;
      closed = true;
      if (timer) clearInterval(timer);
      hub.remove(subscriber);
    };
    req.on("close", finish);

    try {
      const replay = await store.exclusive(({ readAfter }) => {
        const messages = readAfter(afterId);
        if (!closed) hub.add(subscriber);
        return messages;
      });
      if (closed) return;
      for (const message of replay) subscriber.send(message);
      timer = setInterval(() => {
        res.write(": ping\n\n");
      }, 15000);
      timer.unref();
    } catch {
      finish();
      if (!res.writableEnded) res.end();
    }
  });
}

module.exports = { mountStream };
