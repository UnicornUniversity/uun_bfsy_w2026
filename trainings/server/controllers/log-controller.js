const express = require("express");
const authenticate = require("../middleware/authenticate");
const appendAbl = require("../abl/log/append-abl");
const listAbl = require("../abl/log/list-abl");

const router = express.Router();

router.use(authenticate);

router.post("/", async (req, res) => {
  await appendAbl(req.app.locals.db, req.user, req.body || {});
  res.status(204).end();
});

router.get("/", async (req, res) => {
  res.json(await listAbl(req.app.locals.db, req.user));
});

module.exports = router;
