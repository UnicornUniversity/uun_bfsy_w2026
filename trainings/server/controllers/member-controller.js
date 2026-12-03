const express = require("express");
const authenticate = require("../middleware/authenticate");
const listAbl = require("../abl/member/list-abl");

const router = express.Router();

router.use(authenticate);

router.get("/", async (req, res) => {
  res.json(await listAbl(req.app.locals.db, req.user));
});

module.exports = router;
