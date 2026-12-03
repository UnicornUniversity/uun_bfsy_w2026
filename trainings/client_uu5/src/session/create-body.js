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

function startStamp(value) {
  if (value instanceof Date) return localStamp(value);
  return String(value).slice(0, 16);
}

function integer(value) {
  return Number(value);
}

export function createBody(input) {
  const body = {
    name: String(input.name || "").trim(),
    trainerId: input.trainerId,
    room: String(input.room || "").trim(),
    durationMin: integer(input.durationMin),
    capacity: integer(input.capacity),
    recurrence: input.recurrence,
    start: startStamp(input.start),
  };
  if (input.recurrence === "weekly" && Array.isArray(input.weekdays)) {
    body.weekdays = input.weekdays.map((day) => Number(day && day.value !== undefined ? day.value : day));
  }
  if (input.recurrence !== "none") {
    if (input.until) body.until = String(input.until).slice(0, 10);
    if (input.starts) body.starts = input.starts;
  }
  return body;
}
