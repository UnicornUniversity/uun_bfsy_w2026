function parseStart(value) {
  const match = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), Number(match[4]), Number(match[5]), 0, 0);
  if (date.getFullYear() !== Number(match[1]) || date.getMonth() !== Number(match[2]) - 1 || date.getDate() !== Number(match[3])) return null;
  return date;
}

function parseUntil(value) {
  const match = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 23, 59, 0, 0);
  if (date.getFullYear() !== Number(match[1]) || date.getMonth() !== Number(match[2]) - 1 || date.getDate() !== Number(match[3])) return null;
  return date;
}

function spanDays(start, until) {
  const startDay = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
  const untilDay = Date.UTC(until.getFullYear(), until.getMonth(), until.getDate());
  return Math.round((untilDay - startDay) / 86400000);
}

export function stampDate(date) {
  const pad = (value) => String(value).padStart(2, "0");
  return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate()) + "T" + pad(date.getHours()) + ":" + pad(date.getMinutes());
}

export function planDates(form) {
  const start = parseStart(form.start);
  if (!start || form.recurrence === "none") return { dates: [] };
  const until = parseUntil(form.until);
  if (!until || until.getTime() < start.getTime()) return { dates: [] };

  const wanted =
    form.recurrence === "weekly"
      ? form.weekdays.map((day) => Number(day))
      : form.recurrence === "weekdays"
        ? [1, 2, 3, 4, 5]
        : [0, 1, 2, 3, 4, 5, 6];
  if (form.recurrence === "weekly" && wanted.length === 0) return { dates: [] };

  const dates = [];
  const cursor = new Date(start);
  const daySpan = spanDays(start, until) + 2;
  let guard = 0;
  while (cursor.getTime() <= until.getTime() && guard < daySpan) {
    if (wanted.indexOf(cursor.getDay()) > -1) dates.push(new Date(cursor));
    cursor.setDate(cursor.getDate() + 1);
    guard += 1;
  }
  return { dates };
}
