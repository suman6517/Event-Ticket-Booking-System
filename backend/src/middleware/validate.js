const { AppError } = require("../errors/AppError");

const REQUEST_PROPERTIES = ["body", "params", "query"];
const DEFAULT_OPTIONS = { abortEarly: false };

/**
 * Express 5 exposes req.query through a getter without a setter, so an own
 * data property must shadow it. req.body and req.params are normal own
 * properties and can be assigned directly.
 */
const setRequestProperty = (req, property, value) => {
  if (property === "query") {
    Object.defineProperty(req, "query", {
      value,
      writable: true,
      configurable: true,
      enumerable: true,
    });
    return;
  }

  req[property] = value;
};

/**
 * Creates Express middleware that validates the configured request
 * properties with Joi and replaces them with the validated values.
 *
 * Validation failures are forwarded as a 400 AppError, so the request never
 * reaches the next middleware or route handler.
 */
const validate = (schemas = {}, options = DEFAULT_OPTIONS) => (req, res, next) => {
  for (const property of REQUEST_PROPERTIES) {
    const schema = schemas[property];

    if (!schema) {
      continue;
    }

    const { value, error } = schema.validate(req[property], options);

    if (error) {
      const message = error.details
        .map((detail) => detail.message)
        .join("; ");

      next(new AppError(message, 400));
      return;
    }

    setRequestProperty(req, property, value);
  }

  next();
};

module.exports = { validate };
