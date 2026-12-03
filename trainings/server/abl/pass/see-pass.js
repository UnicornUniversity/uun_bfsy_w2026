const { AppError } = require("../../errors");

function assertCanSeePass(user, subject) {
  if (!subject) throw new AppError(404, "notFound", "User was not found.");
  if (user.role === "admin" || user._id === subject._id) return;
  if (user.role === "trainer" && subject.role === "member") return;
  throw new AppError(403, "forbidden", "You can only see your own pass.");
}

module.exports = { assertCanSeePass };
