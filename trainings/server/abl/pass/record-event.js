const passEventDao = require("../../dao/pass-event-dao");

function recordEvent(db, { userId, type, delta, remainingAfter, session }) {
  return passEventDao.insert(db, {
    userId,
    type,
    delta,
    remainingAfter,
    sessionId: session ? session._id : null,
    sessionName: session ? session.name : null,
    sessionStart: session ? session.start : null,
  });
}

module.exports = recordEvent;
