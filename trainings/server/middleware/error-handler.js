const { AppError } = require("../errors");

function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    next(err);
    return;
  }
  if (err && (err.type === "entity.parse.failed" || (err instanceof SyntaxError && err.status === 400))) {
    res.status(400).json({ error: "invalidDtoIn", message: "Body must be JSON." });
    return;
  }
  if (err && err.type === "entity.too.large") {
    res.status(413).json({ error: "invalidDtoIn", message: "Request body is too large." });
    return;
  }
  if (err instanceof AppError) {
    res.status(err.status).json({ error: err.error, message: err.message });
    return;
  }
  console.error(err);
  res.status(500).json({ error: "unexpected", message: "Unexpected error." });
}

module.exports = errorHandler;
