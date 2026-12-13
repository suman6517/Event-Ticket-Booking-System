const { Booking } = require("../models/Booking");
const { Event } = require("../models/Event");

/**
 * Persistence operations for bookings. Transaction-aware operations require
 * the caller to supply the active transaction.
 */
const findEventByIdForUpdate = (id, transaction) =>
  Event.findByPk(id, {
    transaction,
    lock: transaction.LOCK.UPDATE,
  });

const findBookingByIdForUpdate = (id, transaction) =>
  Booking.findByPk(id, {
    transaction,
    lock: transaction.LOCK.UPDATE,
  });

const createBooking = (attributes, transaction) =>
  Booking.create(attributes, { transaction });

const updateBookingStatus = (booking, status, transaction) =>
  booking.update({ status }, { transaction });

/**
 * Seat changes are an internal consequence of a validated booking operation.
 * Bypass the Event model's positive-seat validator so the final seat can be
 * booked (availableSeats may legitimately become zero).
 */
const updateEventAvailableSeats = (event, availableSeats, transaction) =>
  event.update(
    { availableSeats },
    {
      transaction,
      validate: false,
    }
  );

const findByUserId = (userId) =>
  Booking.findAll({
    where: { userId },
    include: [
      {
        model: Event,
        as: "event",
        required: true,
      },
    ],
    order: [["id", "ASC"]],
  });

module.exports = {
  findEventByIdForUpdate,
  findBookingByIdForUpdate,
  createBooking,
  updateBookingStatus,
  updateEventAvailableSeats,
  findByUserId,
};
