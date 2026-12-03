const { hashPassword } = require("./auth");
const { SEED_CAP, enumerateSessions, formatCzDate, recurrenceLabel } = require("./domain");
const sessionDao = require("./dao/session-dao");
const participationDao = require("./dao/participation-dao");
const userDao = require("./dao/user-dao");
const passEventDao = require("./dao/pass-event-dao");
const settingsDao = require("./dao/settings-dao");
const logDao = require("./dao/log-dao");

const DEMO_USERS = [
  { id: "u-admin", username: "admin", password: "admin", name: "Alex Horák", role: "admin" },
  { id: "u-jana", username: "jana", password: "jana", name: "Jana Nováková", role: "member" },
  { id: "u-petr", username: "petr", password: "petr", name: "Petr Svoboda", role: "member" },
  { id: "u-marek", username: "marek", password: "marek", name: "Marek Novák", role: "trainer" },
  { id: "u-lena", username: "lena", password: "lena", name: "Lena Svobodová", role: "trainer" },
  { id: "u-petra", username: "petra", password: "petra", name: "Petra Dvořáková", role: "trainer" },
  { id: "u-adam", username: "adam", password: "adam", name: "Adam Král", role: "trainer" },
];

function lastPastSlot(weekday, hour, minute) {
  const date = new Date();
  date.setHours(hour, minute, 0, 0);
  const delta = (date.getDay() - weekday + 7) % 7;
  date.setDate(date.getDate() - delta);
  if (date.getTime() >= Date.now()) date.setDate(date.getDate() - 7);
  return date;
}

function untilAfter(start, days) {
  const date = new Date(start);
  date.setDate(date.getDate() + days);
  date.setHours(23, 59, 0, 0);
  return date;
}

const morningStrength = lastPastSlot(1, 7, 0);
const hiit = lastPastSlot(2, 18, 30);
const yoga = lastPastSlot(3, 17, 15);
const spinning = lastPastSlot(1, 6, 30);
const mobility = lastPastSlot(6, 10, 0);
const eveningStrength = lastPastSlot(1, 19, 0);

const SERIES = [
  {
    id: "s-strength-morning",
    name: "Morning strength",
    activity: "Strength",
    trainer: "Marek Novák",
    room: "Studio A",
    durationMin: 60,
    capacity: 10,
    recurrence: "weekly",
    weekdays: [1],
    trainerId: "u-marek",
    start: morningStrength,
    until: untilAfter(morningStrength, 21),
    othersCount: 6,
    confirmedIndexes: [1],
  },
  {
    id: "s-hiit",
    name: "HIIT express",
    activity: "HIIT",
    trainer: "Lena Svobodová",
    room: "Hall 1",
    durationMin: 45,
    capacity: 16,
    recurrence: "weekly",
    weekdays: [2, 4],
    trainerId: "u-lena",
    start: hiit,
    until: untilAfter(hiit, 21),
    othersCount: 16,
    confirmedIndexes: [],
  },
  {
    id: "s-yoga",
    name: "Yoga flow",
    activity: "Yoga",
    trainer: "Petra Dvořáková",
    room: "Studio B",
    durationMin: 75,
    capacity: 14,
    recurrence: "weekly",
    weekdays: [3],
    trainerId: "u-petra",
    start: yoga,
    until: untilAfter(yoga, 21),
    othersCount: 7,
    confirmedIndexes: [0],
  },
  {
    id: "s-spinning",
    name: "Morning spinning",
    activity: "Spinning",
    trainer: "Adam Král",
    room: "Cycle room",
    durationMin: 45,
    capacity: 20,
    recurrence: "weekdays",
    weekdays: [],
    trainerId: "u-adam",
    start: spinning,
    until: untilAfter(spinning, 21),
    othersCount: 11,
    confirmedIndexes: [],
  },
  {
    id: "s-mobility",
    name: "Mobility lab",
    activity: "Mobility",
    trainer: "Petra Dvořáková",
    room: "Studio B",
    durationMin: 50,
    capacity: 12,
    recurrence: "none",
    weekdays: [],
    trainerId: "u-petra",
    start: mobility,
    until: mobility,
    othersCount: 4,
    confirmedIndexes: [],
  },
  {
    id: "s-strength-evening",
    name: "Evening strength",
    activity: "Strength",
    trainer: "Marek Novák",
    room: "Studio A",
    durationMin: 60,
    capacity: 12,
    recurrence: "weekly",
    weekdays: [1, 3, 5],
    trainerId: "u-marek",
    start: eveningStrength,
    until: untilAfter(eveningStrength, 21),
    othersCount: 8,
    confirmedIndexes: [2],
  },
];

function expandSeries(series) {
  const starts =
    series.recurrence === "none"
      ? [series.start.toISOString()]
      : enumerateSessions(series.start, series.until, series.recurrence, series.weekdays, SEED_CAP);
  const untilLabel = series.recurrence === "none" ? "" : formatCzDate(series.until);
  const sessions = [];
  const participations = [];
  starts.forEach((start, index) => {
    const id = series.id + "-" + index;
    const confirmed = (series.confirmedIndexes || []).includes(index);
    sessions.push({
      _id: id,
      seriesId: series.id,
      name: series.name,
      activity: series.activity,
      trainer: series.trainer,
      trainerId: series.trainerId,
      room: series.room,
      durationMin: series.durationMin,
      capacity: series.capacity,
      recurrence: series.recurrence,
      weekdays: series.weekdays,
      patternLabel: recurrenceLabel(series.recurrence, series.weekdays),
      untilLabel,
      start,
      othersCount: series.othersCount,
      confirmedCount: confirmed ? 1 : 0,
    });
    if (confirmed) {
      participations.push({
        _id: "p-" + id + "-u-jana",
        sessionId: id,
        userId: "u-jana",
        guestCount: 0,
        createdAt: start,
      });
    }
  });
  return { sessions, participations };
}

function buildSessionSeed() {
  const expanded = SERIES.map(expandSeries);
  const sessions = expanded.flatMap((item) => item.sessions).sort((a, b) => new Date(a.start) - new Date(b.start));
  const participations = expanded.flatMap((item) => item.participations);
  return { sessions, participations };
}

async function buildUsers() {
  return Promise.all(
    DEMO_USERS.map(async (user) => {
      const { salt, hash } = await hashPassword(user.password);
      return {
        _id: user.id,
        username: user.username,
        name: user.name,
        role: user.role,
        passwordSalt: salt,
        passwordHash: hash,
      };
    }),
  );
}

async function resetDatabase(db) {
  await logDao.deleteAll(db);
  await sessionDao.deleteAll(db);
  await participationDao.deleteAll(db);
  await db.collection("passes").deleteMany({});
  await passEventDao.deleteAll(db);
  const seed = buildSessionSeed();
  await sessionDao.insertMany(db, seed.sessions);
  await participationDao.insertMany(db, seed.participations);
}

async function prepareDatabase(db) {
  await db.collection("users").createIndex({ username: 1 }, { unique: true });
  await db.collection("participations").createIndex({ sessionId: 1, userId: 1 }, { unique: true });
  await db.collection("participations").createIndex({ userId: 1 });
  await db.collection("sessions").createIndex({ start: 1 });
  await db.collection("passEvents").createIndex({ userId: 1, createdAt: -1 });
  await db.collection("logs").createIndex({ at: -1 });
  const users = await db.collection("users").countDocuments();
  if (users === 0) {
    await userDao.insertMany(db, await buildUsers());
    await resetDatabase(db);
  }
  await settingsDao.get(db).then((current) => settingsDao.save(db, current));
  const passes = await db.collection("passes").find({}).toArray();
  for (const pass of passes) {
    if (!pass.issued) continue;
    const existing = await passEventDao.countByUser(db, pass._id);
    if (existing > 0) continue;
    await passEventDao.insert(db, {
      userId: pass._id,
      type: "issue",
      delta: pass.issued,
      remainingAfter: pass.remaining,
    });
  }
}

module.exports = { prepareDatabase, resetDatabase };
