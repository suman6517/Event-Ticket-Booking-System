const express = require("express");
const Joi = require("joi");

const { authenticate } = require("../middleware/authenticate");
const { authorize } = require("../middleware/authorize");
const { validate } = require("../middleware/validate");
const {
  list,
  getById,
  create,
  update,
  remove,
  search,
  addSeats,
} = require("../controllers/event.controller");

// stripUnknown prevents clients from supplying fields such as id.
const VALIDATION_OPTIONS = {
  abortEarly: false,
  stripUnknown: true,
};

const eventFields = {
  eventCode: Joi.string().trim().min(1).max(255),
  name: Joi.string().trim().min(1).max(255),
  venue: Joi.string().trim().min(1).max(255),
  category: Joi.string().trim().min(1).max(255),
  dateTime: Joi.date().iso().greater("now"),
  ticketPrice: Joi.number().positive().max(99999999.99),
  availableSeats: Joi.number().integer().positive().max(2147483647),
};

const createEventSchema = Joi.object({
  eventCode: eventFields.eventCode.required(),
  name: eventFields.name.required(),
  venue: eventFields.venue.required(),
  category: eventFields.category.required(),
  dateTime: eventFields.dateTime.required(),
  ticketPrice: eventFields.ticketPrice.required(),
  availableSeats: eventFields.availableSeats.required(),
});

const updateEventSchema = Joi.object(eventFields).min(1).required();

const eventIdSchema = Joi.object({
  id: Joi.number().integer().positive().required(),
});

const addSeatsSchema = Joi.object({
  seats: Joi.number().integer().positive().max(2147483647).required(),
});

const searchQuerySchema = Joi.object({
  name: Joi.string().trim().min(1).max(255),
  venue: Joi.string().trim().min(1).max(255),
  category: Joi.string().trim().min(1).max(255),
  startDate: Joi.date().iso(),
  endDate: Joi.date().iso(),
  minPrice: Joi.number().min(0).max(99999999.99),
  maxPrice: Joi.number().min(0).max(99999999.99),
});

const router = express.Router();

router.get("/", list);

// Must be registered before "/:id" so "search" is not treated as an event id.
router.get(
  "/search",
  validate({ query: searchQuerySchema }, VALIDATION_OPTIONS),
  search
);

router.get(
  "/:id",
  validate({ params: eventIdSchema }, VALIDATION_OPTIONS),
  getById
);

router.post(
  "/",
  authenticate,
  authorize("ADMIN"),
  validate({ body: createEventSchema }, VALIDATION_OPTIONS),
  create
);

router.put(
  "/:id",
  authenticate,
  authorize("ADMIN"),
  validate(
    { params: eventIdSchema, body: updateEventSchema },
    VALIDATION_OPTIONS
  ),
  update
);

router.post(
  "/:id/add-seats",
  authenticate,
  authorize("ADMIN"),
  validate(
    { params: eventIdSchema, body: addSeatsSchema },
    VALIDATION_OPTIONS
  ),
  addSeats
);

router.delete(
  "/:id",
  authenticate,
  authorize("ADMIN"),
  validate({ params: eventIdSchema }, VALIDATION_OPTIONS),
  remove
);

module.exports = router;
