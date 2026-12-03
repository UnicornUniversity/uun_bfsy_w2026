const express = require("express");
const authenticate = require("../middleware/authenticate");
const loginAbl = require("../abl/auth/login-abl");
const logoutAbl = require("../abl/auth/logout-abl");
const meAbl = require("../abl/auth/me-abl");

const router = express.Router();

router.post("/login", async (req, res) => {
  res.json(await loginAbl(req.app.locals.db, req.body || {}));
});

router.post("/logout", authenticate, async (req, res) => {
  await logoutAbl(req.app.locals.db, req.token);
  res.status(204).end();
});

router.get("/me", authenticate, (req, res) => {
  res.json(meAbl(req.user));
});

module.exports = router;
