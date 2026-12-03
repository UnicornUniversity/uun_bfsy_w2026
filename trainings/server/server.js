const { MongoClient } = require("mongodb");
const { createApp } = require("./app");
const config = require("./config");
const { prepareDatabase } = require("./seed");

async function start(options = {}) {
  const client = new MongoClient(options.mongoUri || config.mongoUri);
  await client.connect();
  const db = client.db(options.dbName || config.dbName);
  try {
    await prepareDatabase(db);
    const app = createApp(db);
    const port = options.port === undefined ? config.port : options.port;
    const server = await listen(app, port);
    return { server, client, db, url: "http://127.0.0.1:" + server.address().port };
  } catch (error) {
    await client.close();
    throw error;
  }
}

function listen(app, port) {
  const server = app.listen(port, "127.0.0.1");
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

async function main() {
  const ctx = await start();
  console.log("Training server listening on " + ctx.url);
  const shutdown = async () => {
    ctx.server.close();
    await ctx.client.close();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

module.exports = { start };
