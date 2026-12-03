export function canChangeOwnAttendance(user, session, now = Date.now()) {
  if (!user || !session) return false;
  if (session.trainerId && session.trainerId === user.id) return false;
  if (user.role === "admin") return true;
  return new Date(session.start).getTime() >= now;
}

export function visibleSessions(rows, scope) {
  const list = rows || [];
  if (scope === "mine") return list.filter((row) => row.confirmedByMe);
  return list;
}

export function isSeries(session) {
  return Boolean(session && session.recurrence && session.recurrence !== "none");
}

export function seesAttendance(user, session) {
  if (!user || !session) return false;
  if (user.role === "member" || user.role === "admin") return true;
  if (user.role === "trainer" && session.trainerId === user.id) return true;
  return Boolean(session.confirmedByMe);
}

export function managesRoster(user, session) {
  if (!user || !session) return false;
  if (user.role === "admin") return true;
  return user.role === "trainer" && session.trainerId === user.id;
}

export function canRemoveParticipant(user, session, now = Date.now()) {
  if (!managesRoster(user, session)) return false;
  if (user.role === "admin") return true;
  return new Date(session.start).getTime() >= now;
}

export function occupancyColor(session) {
  const capacity = Number(session && session.capacity) || 0;
  const taken = Number(session && session.taken) || 0;
  const free = session && session.free != null ? session.free : Math.max(0, capacity - taken);
  if (free <= 0) return "negative";
  if (free <= 2) return "warning";
  return "positive";
}
