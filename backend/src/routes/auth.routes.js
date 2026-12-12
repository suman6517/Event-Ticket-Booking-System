const express = require("express");
const Joi = require("joi");

const { validate } = require("../middleware/validate");
const { register } = require("../controllers/auth.controller");

const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d).+$/;
const PASSWORD_COMPLEXITY_MESSAGE =
  "password must contain at least one letter and one digit";

// stripUnknown removes fields such as role before they can reach the service.
const VALIDATION_OPTIONS = {
  abortEarly: false,
  stripUnknown: true,
};

const registerSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().required(),
  password: Joi.string()
    .min(8)
    .max(72)
    .pattern(PASSWORD_PATTERN)
    .required()
    .messages({
      "string.pattern.base": PASSWORD_COMPLEXITY_MESSAGE,
    }),
});

const router = express.Router();

router.post(
  "/register",
  validate({ body: registerSchema }, VALIDATION_OPTIONS),
  register
);

module.exports = router;
