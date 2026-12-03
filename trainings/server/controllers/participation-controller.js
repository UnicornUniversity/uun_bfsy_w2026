const express = require("express");
const authenticate = require("../middleware/authenticate");
const listAbl = require("../abl/participation/list-abl");
const getAbl = require("../abl/participation/get-abl");
const createAbl = require("../abl/participation/create-abl");
const deleteAbl = require("../abl/participation/delete-abl");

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

router.delete("/:id", async (req, res) => {
  await deleteAbl(req.app.locals.db, req.user, req.params.id);
  res.status(204).end();
});

module.exports = router;
