function clock(date) {
  return String(date.getHours()).padStart(2, "0") + ":" + String(date.getMinutes()).padStart(2, "0");
}

export function formatStart(iso, t) {
  const date = new Date(iso);
  return {
    time: clock(date),
    day: t("day.short." + date.getDay()) + " " + date.getDate() + ". " + (date.getMonth() + 1) + ".",
  };
}

export function formatSpan(iso, durationMin) {
  const start = new Date(iso);
  const minutes = Number(durationMin);
  if (!Number.isFinite(minutes) || minutes <= 0) return clock(start);
  return clock(start) + "–" + clock(new Date(start.getTime() + minutes * 60000));
}

export function sessionHasStarted(session, now = Date.now()) {
  return Boolean(session) && new Date(session.start).getTime() < now;
}

export function canChangeOwnAttendance(user, session) {
  if (!user || !session) return false;
  if (session.trainerId && session.trainerId === user.id) return false;
  if (user.role === "admin") return true;
  return !sessionHasStarted(session);
}

export function managesAttendance(user, session) {
  if (!user) return false;
  if (user.role === "admin") return true;
  return user.role === "trainer" && session.trainerId === user.id;
}

export function seesAttendance(user, session) {
  if (!user || !session) return false;
  if (user.role === "member") return true;
  if (managesAttendance(user, session)) return true;
  return Boolean(session.confirmedByMe);
}

export const WEEKDAY_VALUES = [1, 2, 3, 4, 5, 6, 0];
