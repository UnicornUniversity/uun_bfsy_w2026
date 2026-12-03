const { AppError } = require("../../errors");
const logDao = require("../../dao/log-dao");

const DAY_MS = 86400000;

function invalid(message) {
  throw new AppError(400, "invalidDtoIn", message);
}

function requireName(value) {
  if (typeof value !== "string") invalid("Log name must be 1 to 80 characters.");
  const name = value.trim();
  if (name.length < 1 || name.length > 80) invalid("Log name must be 1 to 80 characters.");
  return name;
}

function optionalText(value, max, message) {
  if (value == null) return null;
  if (typeof value !== "string") invalid(message);
  return value.slice(0, max);
}

function accept(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) invalid("Body must be a JSON object.");
  if (body.kind !== "error" && body.kind !== "measure") invalid("Log kind must be error or measure.");
  const name = requireName(body.name);
  if (body.kind === "error") {
    return {
      kind: "error",
      name,
      message: optionalText(body.message, 500, "Log message must be text."),
      stack: optionalText(body.stack, 4000, "Log stack must be text."),
      durationMs: null,
    };
  }
  if (typeof body.durationMs !== "number" || !Number.isInteger(body.durationMs) || body.durationMs < 0) {
    invalid("Measurement duration must be a whole number from 0.");
  }
  return {
    kind: "measure",
    name,
    message: null,
    stack: null,
    durationMs: Math.min(body.durationMs, DAY_MS),
  };
}

async function appendAbl(db, user, body) {
  const accepted = accept(body);
  await logDao.insert(db, {
    at: new Date().toISOString(),
    userId: String(user._id),
    username: user.username,
    ...accepted,
  });
}

module.exports = appendAbl;
