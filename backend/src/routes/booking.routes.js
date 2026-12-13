const express = require("express");
const Joi = require("joi");

const { authenticate } = require("../middleware/authenticate");
const { validate } = require("../middleware/validate");
const {
  book,
  history,
  cancel,
} = require("../controllers/booking.controller");

const VALIDATION_OPTIONS = {
  abortEarly: false,
  stripUnknown: true,
};

const idParamsSchema = Joi.object({
  id: Joi.number().integer().positive().required(),
});

const bookTicketsSchema = Joi.object({
  tickets: Joi.number()
    .integer()
    .positive()
    .max(2147483647)
    .required(),
});

const router = express.Router();

router.post(
  "/events/:id/book",
  authenticate,
  validate(
    { params: idParamsSchema, body: bookTicketsSchema },
    VALIDATION_OPTIONS
  ),
  book
);

router.get("/bookings/me", authenticate, history);

router.post(
  "/bookings/:id/cancel",
  authenticate,
  validate({ params: idParamsSchema }, VALIDATION_OPTIONS),
  cancel
);

module.exports = router;
