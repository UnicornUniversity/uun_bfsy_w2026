const { publicUser } = require("../../auth");

function participationDto(participation, user, session, pass) {
  const dto = {
    id: participation._id,
    sessionId: participation.sessionId,
    guestCount: participation.guestCount || 0,
    createdAt: participation.createdAt,
    user: user ? publicUser(user) : null,
    session: session
      ? {
          id: session._id,
          name: session.name,
          start: session.start,
          trainerId: session.trainerId || null,
        }
      : null,
  };
  if (pass !== undefined) {
    dto.passRemaining = pass ? pass.remaining : null;
    dto.payment = participation.paidBy === "pass" ? "pass" : "door";
  }
  return dto;
}

module.exports = { participationDto };
