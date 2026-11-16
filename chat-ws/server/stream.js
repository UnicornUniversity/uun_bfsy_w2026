const { WebSocketServer } = require("ws");

function streamAfter(url) {
  const query = url.searchParams.get("after");
  if (query !== null && /^\d+$/.test(query)) {
    const value = Number(query);
    if (Number.isSafeInteger(value)) return value;
  }
  return 0;
}

function mountStream(app, httpServer, { store, hub, origin }) {
  app.get("/api/stream", (req, res) => {
    res.status(400).json({
      error: "invalid",
      message: "This endpoint expects a WebSocket upgrade.",
    });
  });

  const sockets = new WebSocketServer({ noServer: true });
  httpServer.on("upgrade", (req, socket, head) => {
    let url;
    try {
      url = new URL(req.url, "http://127.0.0.1");
    } catch {
      socket.destroy();
      return;
    }
    if (url.pathname !== "/api/stream") {
      socket.destroy();
      return;
    }
    if (req.headers.origin !== origin) {
      socket.write("HTTP/1.1 403 Forbidden\r\nContent-Length: 0\r\nConnection: close\r\n\r\n");
      socket.destroy();
      return;
    }
    sockets.handleUpgrade(req, socket, head, (ws) => {
      const afterId = streamAfter(url);
      let closed = false;
      let timer;
      const subscriber = {
        send(message) {
          setTimeout(() => {
            if (closed || ws.readyState !== ws.OPEN) return;
            ws.send(JSON.stringify({ type: "message", message }));
          }, 0);
        },
      };
      const finish = () => {
        if (closed) return;
        closed = true;
        if (timer) clearInterval(timer);
        hub.remove(subscriber);
      };
      ws.on("close", finish);
      ws.on("message", () => {});
      store
        .exclusive(({ readAfter }) => {
          const messages = readAfter(afterId);
          if (!closed) hub.add(subscriber);
          return messages;
        })
        .then((replay) => {
          if (closed) return;
          for (const message of replay) subscriber.send(message);
          timer = setInterval(() => {
            if (ws.readyState === ws.OPEN) ws.ping();
          }, 15000);
          timer.unref();
        })
        .catch(() => {
          finish();
          ws.close();
        });
    });
  });
}

module.exports = { mountStream };
