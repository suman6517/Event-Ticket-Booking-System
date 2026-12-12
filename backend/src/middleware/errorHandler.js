const { AppError } = require("../errors/AppError");

const INTERNAL_ERROR_MESSAGE = "Internal server error";

/**
 * Converts unmatched routes into a known 404 error so every response
 * goes through the centralized formatter below.
 */
const notFoundHandler = (req, res, next) => {
  next(new AppError("Route not found", 404));
};

/**
 * Centralized error formatter.
 *
 * Known AppErrors keep their message and status. Unexpected errors always
 * return 500, and their details are only exposed outside production.
 */
const errorHandler = (err, req, res, next) => {
  const isKnownError = err instanceof AppError;
  const isProduction = process.env.NODE_ENV === "production";

  const statusCode = isKnownError ? err.statusCode : 500;

  let message = INTERNAL_ERROR_MESSAGE;
  if (isKnownError) {
    message = err.message;
  } else if (!isProduction) {
    message = err.message || INTERNAL_ERROR_MESSAGE;
  }

  res.status(statusCode).json({
    success: false,
    message,
  });
};

module.exports = {
  notFoundHandler,
  errorHandler,
};
