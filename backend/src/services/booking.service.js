const { sequelize } = require("../config/database");
const { AppError } = require("../errors/AppError");
const { BOOKING_STATUS } = require("../models/Booking");
const bookingRepository = require("../repositories/booking.repository");

const EVENT_NOT_FOUND_MESSAGE = "Event not found";
const EVENT_STARTED_MESSAGE = "Event has already started";
const EVENT_SOLD_OUT_MESSAGE = "Event is sold out";
const INSUFFICIENT_SEATS_MESSAGE = "Not enough available seats";
const BOOKING_NOT_FOUND_MESSAGE = "Booking not found";
const BOOKING_OWNER_ONLY_MESSAGE =
  "Only the booking owner can cancel this booking";
const BOOKING_ALREADY_CANCELLED_MESSAGE = "Booking is already cancelled";

const hasStarted = (dateTime) => new Date(dateTime).getTime() <= Date.now();

const calculateTotalPrice = (ticketPrice, tickets) =>
  Number((Number(ticketPrice) * tickets).toFixed(2));

const assertEventIsBookable = (event, tickets) => {
  if (hasStarted(event.dateTime)) {
    throw new AppError(EVENT_STARTED_MESSAGE, 400);
  }

  const availableSeats = Number(event.availableSeats);

  if (availableSeats <= 0) {
    throw new AppError(EVENT_SOLD_OUT_MESSAGE, 400);
  }

  if (tickets > availableSeats) {
    throw new AppError(INSUFFICIENT_SEATS_MESSAGE, 400);
  }
};

/**
 * Books tickets inside a transaction while holding an exclusive row lock on
 * the event. Availability is checked only after the lock is acquired, so two
 * concurrent requests cannot reserve the same seats.
 */
const bookTickets = (eventId, userId, tickets) =>
  sequelize.transaction(async (transaction) => {
    const event = await bookingRepository.findEventByIdForUpdate(
      eventId,
      transaction
    );

    if (!event) {
      throw new AppError(EVENT_NOT_FOUND_MESSAGE, 404);
    }

    assertEventIsBookable(event, tickets);

    const booking = await bookingRepository.createBooking(
      {
        userId,
        eventId: event.id,
        tickets,
        totalPrice: calculateTotalPrice(event.ticketPrice, tickets),
        bookedAt: new Date(),
        status: BOOKING_STATUS.CONFIRMED,
      },
      transaction
    );

    const updatedEvent = await bookingRepository.updateEventAvailableSeats(
      event,
      Number(event.availableSeats) - tickets,
      transaction
    );

    return { booking, event: updatedEvent };
  });

const getUserBookings = (userId) => bookingRepository.findByUserId(userId);

/**
 * Cancels a confirmed booking and restores its seats atomically. The booking
 * row is locked first, then the associated event row, so concurrent cancels
 * cannot restore the same seats twice.
 */
const cancelBooking = (bookingId, userId) =>
  sequelize.transaction(async (transaction) => {
    const booking = await bookingRepository.findBookingByIdForUpdate(
      bookingId,
      transaction
    );

    if (!booking) {
      throw new AppError(BOOKING_NOT_FOUND_MESSAGE, 404);
    }

    if (Number(booking.userId) !== Number(userId)) {
      throw new AppError(BOOKING_OWNER_ONLY_MESSAGE, 403);
    }

    if (booking.status !== BOOKING_STATUS.CONFIRMED) {
      throw new AppError(BOOKING_ALREADY_CANCELLED_MESSAGE, 400);
    }

    const event = await bookingRepository.findEventByIdForUpdate(
      booking.eventId,
      transaction
    );

    if (!event) {
      throw new AppError(EVENT_NOT_FOUND_MESSAGE, 404);
    }

    if (hasStarted(event.dateTime)) {
      throw new AppError(EVENT_STARTED_MESSAGE, 400);
    }

    await bookingRepository.updateBookingStatus(
      booking,
      BOOKING_STATUS.CANCELLED,
      transaction
    );

    const updatedEvent = await bookingRepository.updateEventAvailableSeats(
      event,
      Number(event.availableSeats) + Number(booking.tickets),
      transaction
    );

    return { booking, event: updatedEvent };
  });

module.exports = {
  bookTickets,
  getUserBookings,
  cancelBooking,
};
