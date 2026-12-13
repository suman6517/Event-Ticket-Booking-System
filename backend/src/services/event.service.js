const { AppError } = require("../errors/AppError");
const eventRepository = require("../repositories/event.repository");

const DUPLICATE_EVENT_CODE_MESSAGE = "Event code already exists";

const isDuplicateEventCodeError = (error) =>
  error?.name === "SequelizeUniqueConstraintError";

/**
 * Creates an event after enforcing the unique event-code rule.
 *
 * The database unique index remains the final guard against concurrent
 * requests that pass the initial lookup at the same time.
 */
const createEvent = async (attributes) => {
  const existingEvent = await eventRepository.findByEventCode(
    attributes.eventCode
  );

  if (existingEvent) {
    throw new AppError(DUPLICATE_EVENT_CODE_MESSAGE, 409);
  }

  try {
    return await eventRepository.createEvent(attributes);
  } catch (error) {
    if (isDuplicateEventCodeError(error)) {
      throw new AppError(DUPLICATE_EVENT_CODE_MESSAGE, 409);
    }

    throw error;
  }
};

module.exports = {
  createEvent,
};
