function localStamp(date) {
  const pad = (value) => String(value).padStart(2, "0");
  return (
    date.getFullYear() +
    "-" +
    pad(date.getMonth() + 1) +
    "-" +
    pad(date.getDate()) +
    "T" +
    pad(date.getHours()) +
    ":" +
    pad(date.getMinutes())
  );
}

export function weekStart(now = new Date()) {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const day = start.getDay();
  start.setDate(start.getDate() + (day === 0 ? -6 : 1 - day));
  return start;
}

function addDays(date, days) {
  const next = new Date(date.getTime());
  next.setDate(next.getDate() + days);
  return next;
}

export function planFromThisWeek(sessions, trainerId, now = new Date()) {
  const start = weekStart(now);
  const end = addDays(start, 7);
  const nextEnd = addDays(start, 14);
  const mine = (sessions || []).filter((session) => session.trainerId === trainerId);
  const inRange = (session, from, to) => {
    const time = new Date(session.start).getTime();
    return time >= from.getTime() && time < to.getTime();
  };
  const taken = new Set(
    mine.filter((session) => inRange(session, end, nextEnd)).map((session) => localStamp(new Date(session.start))),
  );
  const source = mine
    .filter((session) => inRange(session, start, end))
    .sort((a, b) => new Date(a.start) - new Date(b.start));
  const items = [];
  let already = 0;
  for (const session of source) {
    const next = addDays(new Date(session.start), 7);
    const stamp = localStamp(next);
    if (taken.has(stamp)) {
      already += 1;
      continue;
    }
    taken.add(stamp);
    items.push({
      start: stamp,
      name: session.name,
      room: session.room,
      durationMin: session.durationMin,
      capacity: session.capacity,
      trainerId,
    });
  }
  return { start, end, items, already };
}
