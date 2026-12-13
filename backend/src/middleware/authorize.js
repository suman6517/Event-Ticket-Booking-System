const { AppError } = require("../errors/AppError");

const VALID_ROLES = Object.freeze(["USER", "ADMIN"]);
const AUTHENTICATION_ERROR_MESSAGE = "Authentication required";
const AUTHORIZATION_ERROR_MESSAGE = "You do not have permission to perform this action";
const CONFIGURATION_ERROR_MESSAGE =
  "authorize requires at least one valid role: USER or ADMIN";

const isValidRole = (role) =>
  typeof role === "string" && VALID_ROLES.includes(role);

const assertValidRoleConfiguration = (allowedRoles) => {
  if (allowedRoles.length === 0 || !allowedRoles.every(isValidRole)) {
    throw new AppError(CONFIGURATION_ERROR_MESSAGE, 500);
  }
};

/**
 * Creates Express middleware that allows access only when the authenticated
 * user's role exactly matches one of the configured roles.
 *
 * The role is read exclusively from req.user, which must be populated by the
 * authenticate middleware. Request body, query, and headers are never used for
 * authorization decisions.
 */
const authorize = (...allowedRoles) => {
  assertValidRoleConfiguration(allowedRoles);

  return (req, res, next) => {
    if (!req.user) {
      next(new AppError(AUTHENTICATION_ERROR_MESSAGE, 401));
      return;
    }

    const { role } = req.user;

    if (!isValidRole(role) || !allowedRoles.includes(role)) {
      next(new AppError(AUTHORIZATION_ERROR_MESSAGE, 403));
      return;
    }

    next();
  };
};

module.exports = { authorize };
