const jwt = require("jsonwebtoken");

const { AppError } = require("../errors/AppError");

const BEARER_TOKEN_PATTERN = /^Bearer ([^\s]+)$/;
const AUTHENTICATION_ERROR_MESSAGE = "Authentication required";

const authenticationError = () => new AppError(AUTHENTICATION_ERROR_MESSAGE, 401);

/**
 * Verifies a Bearer JWT and exposes the trusted payload as req.user.
 *
 * Only HS256 tokens signed with JWT_SECRET are accepted. The middleware never
 * decodes a token as a substitute for verification and does not touch the
 * database; role/ownership checks belong to separate authorization layers.
 */
const authenticate = (req, res, next) => {
  const authorizationHeader = req.headers.authorization;
  const match =
    typeof authorizationHeader === "string" &&
    BEARER_TOKEN_PATTERN.exec(authorizationHeader);

  if (!match) {
    next(authenticationError());
    return;
  }

  let payload;

  try {
    payload = jwt.verify(match[1], process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
  } catch {
    next(authenticationError());
    return;
  }

  req.user = payload;
  next();
};

module.exports = { authenticate };
