const { AppError } = require("../errors/AppError");
const eventRepository = require("../repositories/event.repository");

const EVENT_NOT_FOUND_MESSAGE = "Event not found";
const DUPLICATE_EVENT_CODE_MESSAGE = "Event code already exists";

const isDuplicateEventCodeError = (error) =>
  error?.name === "SequelizeUniqueConstraintError";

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

  await eventRepository.deleteEvent(event);
};

module.exports = {
  listEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
};
