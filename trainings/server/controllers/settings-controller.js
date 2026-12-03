const express = require("express");
const authenticate = require("../middleware/authenticate");
const getAbl = require("../abl/settings/get-abl");
const setAbl = require("../abl/settings/set-abl");

const router = express.Router();

router.get("/", async (req, res) => {
  res.json(await getAbl(req.app.locals.db));
});

router.put("/", authenticate, async (req, res) => {
  res.json(await setAbl(req.app.locals.db, req.user, req.body));
});

module.exports = router;
