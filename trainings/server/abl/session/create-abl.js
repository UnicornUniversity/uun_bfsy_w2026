const Ajv = require("ajv");
const { randomBytes } = require("node:crypto");
const { assertAdmin } = require("../access");
const sessionDao = require("../../dao/session-dao");
const userDao = require("../../dao/user-dao");
const { planSeries, toSessionDto } = require("../../domain");
const { AppError } = require("../../errors");

const ajv = new Ajv();
const validate = ajv.compile({
  type: "object",
  properties: {
    name: { type: "string" },
    activity: { type: "string" },
    trainer: { type: "string" },
    trainerId: { type: "string" },
    room: { type: "string" },
    durationMin: { type: "integer" },
    capacity: { type: "integer" },
    recurrence: { type: "string" },
    weekdays: { type: "array", items: { type: "integer" } },
    start: { type: "string" },
    date: { type: "string" },
    time: { type: "string" },
    until: { type: "string" },
    starts: { type: "array", items: { type: "string" }, maxItems: 250 },
  },
  required: ["name", "room", "durationMin", "capacity", "recurrence"],
});

const LABELS = {
  name: "Name",
  activity: "Activity",
  trainer: "Trainer",
  room: "Room",
  durationMin: "Duration",
  capacity: "Capacity",
  recurrence: "Repeats",
  weekdays: "Weekdays",
  start: "Start",
  until: "Repeat until",
};

function invalidDto(errors) {
  const first = errors && errors[0];
  if (!first) return "Training data is not valid.";
  const key = first.params && first.params.missingProperty ? first.params.missingProperty : (first.instancePath || "").replace(/^\//, "");
  const label = LABELS[key] || "Input";
  if (first.keyword === "required") return label + " is required.";
  return label + " is not valid.";
}

async function resolveTrainer(db, body) {
  if (body.trainerId) {
    const trainer = await userDao.findById(db, body.trainerId);
    if (!trainer || trainer.role !== "trainer") {
      throw new AppError(400, "invalidDtoIn", "Trainer was not found.");
    }
    return trainer;
  }
  const name = typeof body.trainer === "string" ? body.trainer.trim() : "";
  if (!name) return null;
  return userDao.findTrainerByName(db, name);
}

async function createAbl(db, user, body) {
  assertAdmin(user);
  if (!validate(body)) {
    throw new AppError(400, "invalidDtoIn", invalidDto(validate.errors));
  }
  const trainer = await resolveTrainer(db, body);
  const id = "s-" + Date.now().toString(36) + "-" + randomBytes(3).toString("hex");
  const plan = planSeries(body, { id });
  const created = plan.starts.map((start, index) => ({
    _id: plan.id + "-" + index,
    seriesId: plan.id,
    name: plan.name,
    activity: plan.activity,
    trainer: trainer ? trainer.name : plan.trainer,
    trainerId: trainer ? trainer._id : null,
    room: plan.room,
    durationMin: plan.durationMin,
    capacity: plan.capacity,
    recurrence: plan.recurrence,
    weekdays: plan.weekdays,
    patternLabel: plan.patternLabel,
    untilLabel: plan.untilLabel,
    start,
    othersCount: 0,
    confirmedCount: 0,
  }));
  await sessionDao.insertMany(db, created);
  return {
    seriesId: plan.id,
    itemList: created.map((session) => toSessionDto(session, new Set())),
  };
}

module.exports = createAbl;
