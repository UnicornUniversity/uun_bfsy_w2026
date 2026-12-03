const express = require("express");
const authenticate = require("../middleware/authenticate");
const listAbl = require("../abl/session/list-abl");
const getAbl = require("../abl/session/get-abl");
const createAbl = require("../abl/session/create-abl");
const confirmAbl = require("../abl/session/confirm-abl");
const rosterAbl = require("../abl/session/roster-abl");
const setAttendanceAbl = require("../abl/session/set-attendance-abl");
const guestsAbl = require("../abl/session/guests-abl");
const leaveAbl = require("../abl/session/leave-abl");
const deleteAbl = require("../abl/session/delete-abl");

const router = express.Router();

router.use(authenticate);

router.get("/", async (req, res) => {
  res.json(await listAbl(req.app.locals.db, req.user, req.query));
});

router.post("/", async (req, res) => {
  res.status(201).json(await createAbl(req.app.locals.db, req.user, req.body || {}));
});

router.get("/:id", async (req, res) => {
  res.json(await getAbl(req.app.locals.db, req.user, req.params.id));
});

router.get("/:id/roster", async (req, res) => {
  res.json(await rosterAbl(req.app.locals.db, req.user, req.params.id));
});

router.post("/:id/attendance", async (req, res) => {
  res.json(await setAttendanceAbl(req.app.locals.db, req.user, req.params.id, req.body || {}));
});

router.post("/:id/confirm", async (req, res) => {
  res.json(await confirmAbl(req.app.locals.db, req.user, req.params.id, req.body || {}));
});

router.post("/:id/guests", async (req, res) => {
  res.json(await guestsAbl(req.app.locals.db, req.user, req.params.id, req.body || {}));
});

router.post("/:id/leave", async (req, res) => {
  res.json(await leaveAbl(req.app.locals.db, req.user, req.params.id));
});

router.delete("/:id", async (req, res) => {
  await deleteAbl(req.app.locals.db, req.user, req.params.id);
  res.status(204).end();
});

module.exports = router;
