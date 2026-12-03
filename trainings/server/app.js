const express = require("express");
const { AppError } = require("./errors");
const errorHandler = require("./middleware/error-handler");
const authenticate = require("./middleware/authenticate");
const authController = require("./controllers/auth-controller");
const sessionController = require("./controllers/session-controller");
const participationController = require("./controllers/participation-controller");
const trainerController = require("./controllers/trainer-controller");
const passController = require("./controllers/pass-controller");
const userController = require("./controllers/user-controller");
const memberController = require("./controllers/member-controller");
const settingsController = require("./controllers/settings-controller");
const logController = require("./controllers/log-controller");
const resetAbl = require("./abl/admin/reset-abl");

function createApp(db) {
  const app = express();
  app.locals.db = db;
  app.disable("x-powered-by");

  app.use((req, res, next) => {
    res.set({
      "access-control-allow-origin": "*",
      "access-control-allow-headers": "authorization, content-type",
      "access-control-allow-methods": "GET, POST, PUT, DELETE, OPTIONS",
      "access-control-max-age": "600",
    });
    if (req.method === "OPTIONS") {
      res.status(204).end();
      return;
    }
    next();
  });

  app.use(express.json({ limit: "2mb" }));

  app.use((req, res, next) => {
    if (Array.isArray(req.body)) {
      next(new AppError(400, "invalidDtoIn", "Body must be a JSON object."));
      return;
    }
    next();
  });

  app.get("/api/health", async (req, res) => {
    await req.app.locals.db.command({ ping: 1 });
    res.json({ status: "ok" });
  });

  app.use("/api/auth", authController);
  app.use("/api/sessions", sessionController);
  app.use("/api/participations", participationController);
  app.use("/api/trainers", trainerController);
  app.use("/api/passes", passController);
  app.use("/api/users", userController);
  app.use("/api/members", memberController);
  app.use("/api/settings", settingsController);
  app.use("/api/logs", logController);

  const admin = express.Router();
  admin.use(authenticate);
  admin.post("/reset", async (req, res) => {
    await resetAbl(req.app.locals.db, req.user);
    res.status(204).end();
  });
  app.use("/api/admin", admin);

  app.use((req, res) => {
    res.status(404).json({ error: "notFound", message: "This address does not exist." });
  });
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
