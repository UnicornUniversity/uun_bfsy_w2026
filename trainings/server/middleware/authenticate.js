const { AppError } = require("../errors");
const tokenDao = require("../dao/token-dao");

async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice("Bearer ".length).trim() : "";
    if (!token) throw new AppError(401, "unauthenticated", "Sign in is required.");
    const user = await tokenDao.findUser(req.app.locals.db, token);
    if (!user) throw new AppError(401, "unauthenticated", "Sign in is required.");
    req.token = token;
    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

module.exports = authenticate;
