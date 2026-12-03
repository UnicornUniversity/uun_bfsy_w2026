const { AppError } = require("./errors");

const WEEKDAY_LABELS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const RECURRENCE = new Set(["none", "daily", "weekdays", "weekly"]);
const SEED_CAP = 3;

function recurrenceLabel(recurrence, weekdays) {
  if (recurrence === "daily") return "Every day";
  if (recurrence === "weekdays") return "Every weekday";
  if (recurrence === "weekly") {
    const names = (weekdays || [])
      .map((day) => Number(day))
      .filter((day) => day >= 0 && day <= 6)
      .sort((a, b) => (a === 0 ? 7 : a) - (b === 0 ? 7 : b))
      .map((day) => WEEKDAY_LABELS[day]);
    if (names.length === 0) return "Every week";
    if (names.length === 1) return "Every " + names[0];
    return "Every " + names.slice(0, -1).join(", ") + " and " + names[names.length - 1];
  }
  return "Does not repeat";
}

function formatCzDate(date) {
  return date.getDate() + ". " + (date.getMonth() + 1) + ". " + date.getFullYear();
}

function parseCzDate(str) {
  const match = String(str || "").trim().match(/^(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})$/);
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  return date;
}

function parseTime(str) {
  const match = String(str || "").trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return null;
  return { hour, minute };
}

function parseLocalDateTime(value) {
  const match = String(value || "").trim().match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), Number(match[4]), Number(match[5]), 0, 0);
  if (
    date.getFullYear() !== Number(match[1]) ||
    date.getMonth() !== Number(match[2]) - 1 ||
    date.getDate() !== Number(match[3])
  ) {
    return null;
  }
  return date;
}

function parseLocalDate(value) {
  const match = String(value || "").trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 23, 59, 0, 0);
  if (date.getFullYear() !== Number(match[1]) || date.getMonth() !== Number(match[2]) - 1 || date.getDate() !== Number(match[3])) {
    return null;
  }
  return date;
}

function parseUntil(value) {
  const iso = parseLocalDate(value);
  if (iso) return iso;
  const cz = parseCzDate(value);
  if (!cz) return null;
  return new Date(cz.getFullYear(), cz.getMonth(), cz.getDate(), 23, 59, 0, 0);
}

function enumerateSessions(start, until, recurrence, weekdays, cap) {
  if (recurrence === "none") return [start.toISOString()];
  const wanted =
    recurrence === "weekly"
      ? (weekdays || []).map((day) => Number(day))
      : recurrence === "weekdays"
        ? [1, 2, 3, 4, 5]
        : [0, 1, 2, 3, 4, 5, 6];
  const sessions = [];
  const cursor = new Date(start);
  const daySpan = Math.floor((until.getTime() - start.getTime()) / 86400000) + 3;
  let guard = 0;
  while (cursor.getTime() <= until.getTime() && sessions.length < cap && guard < daySpan) {
    if (wanted.indexOf(cursor.getDay()) > -1) sessions.push(new Date(cursor).toISOString());
    cursor.setDate(cursor.getDate() + 1);
    guard += 1;
  }
  return sessions;
}

function readChosenStarts(body, generated) {
  if (!Array.isArray(body.starts)) return generated;
  const allowed = new Set(generated);
  const chosen = new Set();
  for (const value of body.starts) {
    const date = parseLocalDateTime(value);
    if (!date) {
      throw new AppError(400, "invalidDtoIn", "Enter start as 2026-11-02T18:00, or date 2. 11. 2026 and time 18:00.");
    }
    const iso = date.toISOString();
    if (!allowed.has(iso)) {
      throw new AppError(400, "invalidDtoIn", "One of the dates is not part of this repeat.");
    }
    chosen.add(iso);
  }
  return generated.filter((iso) => chosen.has(iso));
}

function requireText(value, label, max) {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text || text.length > max) {
    throw new AppError(400, "invalidDtoIn", label + " is required.");
  }
  return text;
}

function optionalText(value, max) {
  const text = typeof value === "string" ? value.trim() : "";
  if (text.length > max) {
    throw new AppError(400, "invalidDtoIn", "Activity is not valid.");
  }
  return text;
}

function requireInteger(value, label, min, max) {
  const number = Number(value);
  if (!Number.isInteger(number) || number < min || number > max) {
    throw new AppError(400, "invalidDtoIn", label + " must be a whole number from " + min + " to " + max + ".");
  }
  return number;
}

function planSeries(body, { id }) {
  const name = requireText(body.name, "Name", 80);
  const activity = optionalText(body.activity, 40);
  const trainerText = typeof body.trainer === "string" ? body.trainer.trim() : "";
  if (!trainerText && !body.trainerId) {
    throw new AppError(400, "invalidDtoIn", "Trainer is required.");
  }
  if (trainerText.length > 80) {
    throw new AppError(400, "invalidDtoIn", "Trainer is required.");
  }
  const trainer = trainerText || "Trainer";
  const room = requireText(body.room, "Room", 40);
  const durationMin = requireInteger(body.durationMin, "Duration", 15, 180);
  const capacity = requireInteger(body.capacity, "Capacity", 1, 40);
  const recurrence = body.recurrence;
  if (!RECURRENCE.has(recurrence)) {
    throw new AppError(400, "invalidDtoIn", "Repeats must be none, daily, weekdays, or weekly.");
  }

  const start = body.start ? parseLocalDateTime(body.start) : null;
  const fromParts = !start && body.date ? parseCzDate(body.date) : null;
  const time = !start && body.time ? parseTime(body.time) : null;
  const startDate =
    start || (fromParts && time ? new Date(fromParts.getFullYear(), fromParts.getMonth(), fromParts.getDate(), time.hour, time.minute, 0, 0) : null);
  if (!startDate) {
    throw new AppError(400, "invalidDtoIn", "Enter start as 2026-11-02T18:00, or date 2. 11. 2026 and time 18:00.");
  }

  let weekdays = [];
  if (recurrence === "weekly") {
    if (!Array.isArray(body.weekdays) || body.weekdays.length === 0) {
      throw new AppError(400, "invalidDtoIn", "Select at least one weekday.");
    }
    weekdays = [...new Set(body.weekdays.map((day) => Number(day)))];
    if (weekdays.some((day) => !Number.isInteger(day) || day < 0 || day > 6)) {
      throw new AppError(400, "invalidDtoIn", "Weekdays are numbered 0 (Sunday) through 6 (Saturday).");
    }
  }

  let until = startDate;
  if (recurrence !== "none") {
    const untilDate = parseUntil(body.until);
    if (!untilDate) {
      throw new AppError(400, "invalidDtoIn", "Enter repeat until as 2026-11-30 or 30. 11. 2026.");
    }
    if (untilDate.getTime() < startDate.getTime()) {
      throw new AppError(400, "invalidDtoIn", "Repeat until must be on or after the start.");
    }
    until = untilDate;
  }

  const generated = enumerateSessions(startDate, until, recurrence, weekdays, Number.POSITIVE_INFINITY);
  const starts = readChosenStarts(body, generated);
  if (starts.length === 0) {
    throw new AppError(400, "invalidDtoIn", "No sessions fall between the start and the end date.");
  }

  const untilLabel = recurrence === "none" ? "" : formatCzDate(until);
  return {
    id,
    name,
    activity,
    trainer,
    room,
    durationMin,
    capacity,
    recurrence,
    weekdays,
    patternLabel: recurrenceLabel(recurrence, weekdays),
    untilLabel,
    starts,
  };
}

function toSessionDto(session, joinedIds, myGuestCount = 0, myPayment = null) {
  const taken = session.othersCount + session.confirmedCount;
  const confirmedByMe = Boolean(joinedIds && joinedIds.has(session._id));
  const status = confirmedByMe ? "confirmed" : taken >= session.capacity ? "full" : "open";
  return {
    id: session._id,
    seriesId: session.seriesId,
    name: session.name,
    activity: session.activity,
    trainer: session.trainer,
    trainerId: session.trainerId || null,
    room: session.room,
    durationMin: session.durationMin,
    capacity: session.capacity,
    recurrence: session.recurrence,
    weekdays: session.weekdays,
    patternLabel: session.patternLabel,
    untilLabel: session.untilLabel,
    start: session.start,
    othersCount: session.othersCount,
    taken,
    free: Math.max(0, session.capacity - taken),
    status,
    confirmedByMe,
    myGuestCount: confirmedByMe ? myGuestCount || 0 : 0,
    myPayment: confirmedByMe && (myPayment === "pass" || myPayment === "door") ? myPayment : null,
  };
}

module.exports = {
  SEED_CAP,
  enumerateSessions,
  formatCzDate,
  recurrenceLabel,
  planSeries,
  toSessionDto,
};
