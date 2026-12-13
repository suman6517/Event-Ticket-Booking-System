const { Op } = require("sequelize");

const { sequelize } = require("../config/database");
const { Event } = require("../models/Event");

/**
 * Persistence operations for events. No HTTP or business logic belongs here.
 */

// Escape user-supplied LIKE wildcards so % and _ are matched literally.
const escapeLikePattern = (value) =>
  String(value).replace(/[\\%_]/g, (character) => `\\${character}`);

const caseInsensitiveLike = (field, value) =>
  sequelize.where(
    sequelize.fn("LOWER", sequelize.col(field)),
    Op.like,
    `%${escapeLikePattern(String(value).toLowerCase())}%`
  );

const findByFilters = (filters = {}) => {
  const conditions = [];

  if (filters.name !== undefined) {
    conditions.push(caseInsensitiveLike("name", filters.name));
  }

  if (filters.venue !== undefined) {
    conditions.push(caseInsensitiveLike("venue", filters.venue));
  }

  if (filters.category !== undefined) {
    conditions.push({ category: filters.category });
  }

  if (filters.startDate !== undefined || filters.endDate !== undefined) {
    const dateTime = {};

    if (filters.startDate !== undefined) {
      dateTime[Op.gte] = filters.startDate;
    }

    if (filters.endDate !== undefined) {
      dateTime[Op.lte] = filters.endDate;
    }

    conditions.push({ dateTime });
  }

  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    const ticketPrice = {};

    if (filters.minPrice !== undefined) {
      ticketPrice[Op.gte] = filters.minPrice;
    }

    if (filters.maxPrice !== undefined) {
      ticketPrice[Op.lte] = filters.maxPrice;
    }

    conditions.push({ ticketPrice });
  }

  return Event.findAll({
    where: conditions.length > 0 ? { [Op.and]: conditions } : undefined,
    order: [["id", "ASC"]],
  });
};

const findAll = () => findByFilters();

const findById = (id) => Event.findByPk(id);

const findByEventCode = (eventCode) =>
  Event.findOne({ where: { eventCode } });

const createEvent = (attributes) => Event.create(attributes);

const updateEvent = (event, attributes) => event.update(attributes);

const deleteEvent = (event) => event.destroy();

/**
 * Atomically increases availableSeats in a single UPDATE
 * (availableSeats = availableSeats + seats). Concurrent requests therefore
 * cannot overwrite each other's increments with a stale read value.
 * Returns the number of affected rows.
 */
const addSeats = (id, seats) =>
  Event.increment("availableSeats", {
    by: seats,
    where: { id },
  });

module.exports = {
  findAll,
  findByFilters,
  findById,
  findByEventCode,
  createEvent,
  updateEvent,
  deleteEvent,
  addSeats,
};
