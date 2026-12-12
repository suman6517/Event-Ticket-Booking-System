/**
 * Error with an application-owned message and HTTP status code.
 * Used for expected failures that are safe to return to clients.
 */
class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);

    this.name = "AppError";
    this.statusCode = statusCode;
  }
}

module.exports = { AppError };
