const express = require("express");

function createHub() {
  const subscribers = new Set();
  return {
    add(subscriber) {
      subscribers.add(subscriber);
    },
    remove(subscriber) {
      subscribers.delete(subscriber);
    },
    publish(message) {
      for (const subscriber of subscribers) {
        try {
          subscriber.send(message);
        } catch {
          subscribers.delete(subscriber);
        }
      }
    },
  };
}

function createApp({ store, hub }) {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json());

  app.get("/api/users", (req, res) => {
    res.json(store.users);
  });

  app.get("/api/messages", async (req, res, next) => {
    try {
      res.json(await store.list());
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/messages", async (req, res, next) => {
    try {
      const message = await store.append({
        author: req.body && req.body.author,
        text: req.body && req.body.text,
      });
      hub.publish(message);
      res.status(201).json(message);
    } catch (error) {
      next(error);
    }
  });

  app.use((error, req, res, next) => {
    if (res.headersSent) {
      next(error);
      return;
    }
    if (error.status === 400 || error.type === "entity.parse.failed") {
      res.status(400).json({
        error: "invalid",
        message: error.type === "entity.parse.failed" ? "Request body must be JSON." : error.message,
      });
      return;
    }
    res.status(500).json({ error: "failed", message: "The message could not be saved." });
  });

  return app;
}

module.exports = { createApp, createHub };
