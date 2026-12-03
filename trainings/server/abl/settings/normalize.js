const { AppError } = require("../../errors");

const THEME_IDS = new Set([
  "lime",
  "clay",
  "navy",
  "forest",
  "ocean",
  "lagoon",
  "sky",
  "berry",
  "grape",
  "rose",
  "coral",
  "sand",
  "moss",
  "slate",
  "wine",
  "ink",
  "gold",
  "mint",
]);

const RADII = new Set(["none", "slight", "soft", "round"]);

const DEFAULTS = {
  themeId: "lime",
  radius: "round",
  defaultRoom: "",
  defaultCapacity: 12,
  passesEnabled: true,
  appTitle: "",
  weekTemplate: { name: "", room: "", durationMin: 60, slots: [] },
};

const WEEKDAYS = new Set([0, 1, 2, 3, 4, 5, 6]);
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
const START_TIME = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;

function requireTheme(value) {
  if (!THEME_IDS.has(value)) {
    throw new AppError(400, "invalidDtoIn", "Choose a colour scheme the gym knows.");
  }
  return value;
}

function requireRadius(value) {
  if (!RADII.has(value)) {
    throw new AppError(400, "invalidDtoIn", "Corner radius is not one of the choices.");
  }
  return value;
}

function requireRoom(value) {
  if (typeof value !== "string" || value.trim().length > 80) {
    throw new AppError(400, "invalidDtoIn", "The default room must be 80 characters or fewer.");
  }
  return value.trim();
}

function requireCapacity(value) {
  const capacity = typeof value === "number" ? value : typeof value === "string" && /^[0-9]+$/.test(value) ? Number(value) : NaN;
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 100) {
    throw new AppError(400, "invalidDtoIn", "Capacity must be a whole number from 1 to 100.");
  }
  return capacity;
}

function requirePasses(value) {
  if (typeof value !== "boolean") {
    throw new AppError(400, "invalidDtoIn", "Passes are either on or off.");
  }
  return value;
}

function requireTemplateText(value, max, message) {
  if (typeof value !== "string" || value.trim().length > max) {
    throw new AppError(400, "invalidDtoIn", message);
  }
  return value.trim();
}

function requireTemplateDuration(value) {
  const duration = typeof value === "number" ? value : typeof value === "string" && /^[0-9]+$/.test(value) ? Number(value) : NaN;
  if (!Number.isInteger(duration) || duration < 15 || duration > 180) {
    throw new AppError(400, "invalidDtoIn", "Template duration must be a whole number from 15 to 180.");
  }
  return duration;
}

function requireTemplateSlots(value) {
  if (!Array.isArray(value) || value.length > 7) {
    throw new AppError(400, "invalidDtoIn", "The week template is a list of days.");
  }
  const seen = new Set();
  const slots = [];
  for (const item of value) {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new AppError(400, "invalidDtoIn", "The week template is a list of days.");
    }
    const weekday = typeof item.weekday === "number" ? item.weekday : Number(item.weekday);
    if (!WEEKDAYS.has(weekday) || seen.has(weekday)) {
      throw new AppError(400, "invalidDtoIn", "Each template day is a weekday, once.");
    }
    if (typeof item.start !== "string" || !START_TIME.test(item.start)) {
      throw new AppError(400, "invalidDtoIn", "Each template day needs a start time.");
    }
    seen.add(weekday);
    slots.push({ weekday, start: item.start });
  }
  slots.sort((left, right) => DAY_ORDER.indexOf(left.weekday) - DAY_ORDER.indexOf(right.weekday));
  return slots;
}

function requireWeekTemplate(value) {
  const source = Array.isArray(value) ? { slots: value } : value;
  if (!source || typeof source !== "object") {
    throw new AppError(400, "invalidDtoIn", "The week template is a list of days.");
  }
  const name = requireTemplateText(
    source.name === undefined ? "" : source.name,
    80,
    "The template name must be 80 characters or fewer.",
  );
  const room = requireTemplateText(
    source.room === undefined ? "" : source.room,
    40,
    "The template place must be 40 characters or fewer.",
  );
  const durationMin = requireTemplateDuration(source.durationMin === undefined ? DEFAULTS.weekTemplate.durationMin : source.durationMin);
  const slots = requireTemplateSlots(source.slots === undefined ? [] : source.slots);
  if (slots.length > 0 && !name) {
    throw new AppError(400, "invalidDtoIn", "The template needs a name.");
  }
  if (slots.length > 0 && !room) {
    throw new AppError(400, "invalidDtoIn", "The template needs a place.");
  }
  return { name, room, durationMin, slots };
}

function normalizeSettings(input) {
  const source = input || {};
  return {
    themeId: requireTheme(source.themeId === undefined ? DEFAULTS.themeId : source.themeId),
    radius: requireRadius(source.radius === undefined ? DEFAULTS.radius : source.radius),
    defaultRoom: requireRoom(source.defaultRoom === undefined ? DEFAULTS.defaultRoom : source.defaultRoom),
    defaultCapacity: requireCapacity(source.defaultCapacity === undefined ? DEFAULTS.defaultCapacity : source.defaultCapacity),
    passesEnabled: requirePasses(source.passesEnabled === undefined ? DEFAULTS.passesEnabled : source.passesEnabled),
    appTitle: requireTemplateText(
      source.appTitle === undefined ? DEFAULTS.appTitle : source.appTitle,
      40,
      "The page title must be 40 characters or fewer.",
    ),
    weekTemplate: requireWeekTemplate(source.weekTemplate === undefined ? DEFAULTS.weekTemplate : source.weekTemplate),
  };
}

module.exports = { DEFAULTS, normalizeSettings, THEME_IDS, RADII };
