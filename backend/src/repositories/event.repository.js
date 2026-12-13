const { Event } = require("../models/Event");

/**
 * Persistence operations for events. No HTTP or business logic belongs here.
 */
const findByEventCode = (eventCode) =>
  Event.findOne({ where: { eventCode } });

const createEvent = (attributes) => Event.create(attributes);

module.exports = {
  findByEventCode,
  createEvent,
};
