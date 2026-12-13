const express = require("express");
const Joi = require("joi");

const { authenticate } = require("../middleware/authenticate");
const { validate } = require("../middleware/validate");
const { register, login, me } = require("../controllers/auth.controller");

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

// Login only requires a non-empty password; registration rules do not apply.
const loginSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().required(),
  password: Joi.string().required(),
});

const router = express.Router();

router.post(
  "/register",
  validate({ body: registerSchema }, VALIDATION_OPTIONS),
  register
);

router.post(
  "/login",
  validate({ body: loginSchema }, VALIDATION_OPTIONS),
  login
);

router.get("/me", authenticate, me);

module.exports = router;
