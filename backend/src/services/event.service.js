const { AppError } = require("../errors/AppError");
const eventRepository = require("../repositories/event.repository");

const EVENT_NOT_FOUND_MESSAGE = "Event not found";
const DUPLICATE_EVENT_CODE_MESSAGE = "Event code already exists";
const INVALID_DATE_RANGE_MESSAGE =
  "startDate must be on or before endDate";
const INVALID_PRICE_RANGE_MESSAGE =
  "minPrice must not exceed maxPrice";
const SEAT_OVERFLOW_MESSAGE =
  "Adding these seats would exceed the maximum available seats";
const EVENT_HAS_BOOKINGS_MESSAGE =
  "Cannot delete this event because existing bookings are associated with it.";
const MAX_AVAILABLE_SEATS = 2147483647;

const isDuplicateEventCodeError = (error) =>
  error?.name === "SequelizeUniqueConstraintError";

const isForeignKeyConstraintError = (error) =>
  error?.name === "SequelizeForeignKeyConstraintError";

const duplicateEventCodeError = () =>
  new AppError(DUPLICATE_EVENT_CODE_MESSAGE, 409);

/**
 * The database unique index remains the final guard against concurrent
 * requests that pass the initial lookup at the same time.
 */
const saveWithDuplicateCodeHandling = async (operation) => {
  try {
    return await operation();
  } catch (error) {
    if (isDuplicateEventCodeError(error)) {
      throw duplicateEventCodeError();
    }

    throw error;
  }
};

const assertEventCodeAvailable = async (eventCode, currentEventId) => {
  const existingEvent = await eventRepository.findByEventCode(eventCode);

  if (existingEvent && existingEvent.id !== currentEventId) {
    throw duplicateEventCodeError();
  }
};

const listEvents = () => eventRepository.findAll();

const getEventById = async (id) => {
  const event = await eventRepository.findById(id);

  if (!event) {
    throw new AppError(EVENT_NOT_FOUND_MESSAGE, 404);
  }

  return event;
};

/**
 * Creates an event after enforcing the unique event-code rule.
 */
const createEvent = async (attributes) => {
  await assertEventCodeAvailable(attributes.eventCode);

  return saveWithDuplicateCodeHandling(() =>
    eventRepository.createEvent(attributes)
  );
};

/**
 * Updates only the supplied fields. The current event keeps its own event
 * code without being treated as a duplicate.
 */
const updateEvent = async (id, attributes) => {
  const event = await getEventById(id);

  if (attributes.eventCode !== undefined) {
    await assertEventCodeAvailable(attributes.eventCode, event.id);
  }

  return saveWithDuplicateCodeHandling(() =>
    eventRepository.updateEvent(event, attributes)
  );
};

const deleteEvent = async (id) => {
  const event = await getEventById(id);

  try {
    await eventRepository.deleteEvent(event);
  } catch (error) {
    // Bookings reference events with ON DELETE RESTRICT, so the database
    // rejects deletion while bookings exist. Only that specific error
    // becomes a 409; every other error keeps its original handling and
    // no raw SQL/database details reach the response.
    if (isForeignKeyConstraintError(error)) {
      throw new AppError(EVENT_HAS_BOOKINGS_MESSAGE, 409);
    }

    throw error;
  }
};

/**
 * Adds seats to an event using an atomic database increment, so concurrent
 * requests never lose updates and no other event field (or booking) changes.
 * Sold-out events (availableSeats = 0) can also receive seats.
 */
const addSeatsToEvent = async (id, seats) => {
  const event = await getEventById(id);

  if (Number(event.availableSeats) + seats > MAX_AVAILABLE_SEATS) {
    throw new AppError(SEAT_OVERFLOW_MESSAGE, 400);
  }

  const [affectedRows] = await eventRepository.addSeats(event.id, seats);

  if (!affectedRows) {
    throw new AppError(EVENT_NOT_FOUND_MESSAGE, 404);
  }

  return eventRepository.findById(event.id);
};

/**
 * Searches events with AND-combined filters. Boundary values are inclusive.
 * Contradictory ranges are rejected here as business rules; individual
 * value validation (types, negative prices, invalid dates) happens in the
 * route Joi schema.
 */
const searchEvents = (filters = {}) => {
  if (
    filters.startDate !== undefined &&
    filters.endDate !== undefined &&
    new Date(filters.startDate).getTime() >
      new Date(filters.endDate).getTime()
  ) {
    throw new AppError(INVALID_DATE_RANGE_MESSAGE, 400);
  }

  if (
    filters.minPrice !== undefined &&
    filters.maxPrice !== undefined &&
    Number(filters.minPrice) > Number(filters.maxPrice)
  ) {
    throw new AppError(INVALID_PRICE_RANGE_MESSAGE, 400);
  }

  return eventRepository.findByFilters(filters);
};

module.exports = {
  listEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
  addSeatsToEvent,
  searchEvents,
};
