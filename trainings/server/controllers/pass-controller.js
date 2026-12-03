const express = require("express");
const authenticate = require("../middleware/authenticate");
const getAbl = require("../abl/pass/get-abl");
const addAbl = require("../abl/pass/add-abl");
const revokeAbl = require("../abl/pass/revoke-abl");
const eventsAbl = require("../abl/pass/events-abl");

const router = express.Router();

router.use(authenticate);

router.get("/", async (req, res) => {
  res.json(await getAbl(req.app.locals.db, req.user, req.user._id));
});

router.get("/:userId/events", async (req, res) => {
  res.json(await eventsAbl(req.app.locals.db, req.user, req.params.userId));
});

router.get("/:userId", async (req, res) => {
  res.json(await getAbl(req.app.locals.db, req.user, req.params.userId));
});

router.post("/", async (req, res) => {
  res.json(await addAbl(req.app.locals.db, req.user, req.body || {}));
});

router.delete("/:userId", async (req, res) => {
  res.json(await revokeAbl(req.app.locals.db, req.user, req.params.userId));
});

module.exports = router;
