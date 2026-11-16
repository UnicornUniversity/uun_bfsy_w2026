const path = require("node:path");
const { createApp, createHub } = require("./app");
const { createStore } = require("./store");
const { mountStream } = require("./stream");

function waitUntilListening(server) {
  return new Promise((resolve, reject) => {
    const onError = (error) => {
      server.off("listening", onListening);
      reject(error);
    };
    const onListening = () => {
      server.off("error", onError);
      resolve(server);
    };
    server.once("error", onError);
    server.once("listening", onListening);
  });
}

async function start({ store, port } = {}) {
  const activeStore = store || createStore(path.join(__dirname, "data", "messages.json"));
  const hub = createHub();
  const app = createApp({ store: activeStore, hub });
  const chosen = port === undefined ? Number(process.env.PORT) || 4091 : port;
  const server = app.listen(chosen, "127.0.0.1");
  mountStream(app, server, {
    store: activeStore,
    hub,
    origin: "http://127.0.0.1:5181",
  });
  await waitUntilListening(server);
  return {
    server,
    store: activeStore,
    url: "http://127.0.0.1:" + server.address().port,
  };
}

async function main() {
  const ctx = await start();
  console.log("Chat WebSocket listening on " + ctx.url);
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

module.exports = { start };
