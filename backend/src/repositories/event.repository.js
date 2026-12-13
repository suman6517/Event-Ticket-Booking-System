const { Event } = require("../models/Event");

/**
 * Persistence operations for events. No HTTP or business logic belongs here.
 */
const findAll = () => Event.findAll({ order: [["id", "ASC"]] });

const findById = (id) => Event.findByPk(id);

const findByEventCode = (eventCode) =>
  Event.findOne({ where: { eventCode } });

const createEvent = (attributes) => Event.create(attributes);

const updateEvent = (event, attributes) => event.update(attributes);

const deleteEvent = (event) => event.destroy();

module.exports = {
  findAll,
  findById,
  findByEventCode,
  createEvent,
  updateEvent,
  deleteEvent,
};
