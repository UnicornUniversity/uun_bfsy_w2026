const passEventDao = require("../../dao/pass-event-dao");
const userDao = require("../../dao/user-dao");
const { assertCanSeePass } = require("./see-pass");

function toEventDto(event) {
  return {
    id: event._id,
    type: event.type,
    delta: event.delta,
    remainingAfter: event.remainingAfter,
    sessionName: event.sessionName || null,
    sessionStart: event.sessionStart || null,
    createdAt: event.createdAt,
  };
}

async function eventsAbl(db, user, userId) {
  const subject = await userDao.findById(db, userId);
  assertCanSeePass(user, subject);
  const events = await passEventDao.listByUser(db, userId);
  return { itemList: events.map(toEventDto) };
}

module.exports = eventsAbl;
