const express = require("express");
const Joi = require("joi");

const { authenticate } = require("../middleware/authenticate");
const { authorize } = require("../middleware/authorize");
const { validate } = require("../middleware/validate");
const { create } = require("../controllers/event.controller");

// stripUnknown prevents clients from supplying fields such as id.
const VALIDATION_OPTIONS = {
  abortEarly: false,
  stripUnknown: true,
};

const createEventSchema = Joi.object({
  eventCode: Joi.string().trim().min(1).max(255).required(),
  name: Joi.string().trim().min(1).max(255).required(),
  venue: Joi.string().trim().min(1).max(255).required(),
  category: Joi.string().trim().min(1).max(255).required(),
  dateTime: Joi.date().iso().greater("now").required(),
  ticketPrice: Joi.number().positive().max(99999999.99).required(),
  availableSeats: Joi.number().integer().positive().max(2147483647).required(),
});

const router = express.Router();

router.post(
  "/",
  authenticate,
  authorize("ADMIN"),
  validate({ body: createEventSchema }, VALIDATION_OPTIONS),
  create
);

module.exports = router;
