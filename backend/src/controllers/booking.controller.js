const { toPublicEvent } = require("../mappers/event.mapper");
const {
  bookTickets,
  getUserBookings,
  cancelBooking,
} = require("../services/booking.service");

const toPublicBooking = (booking, event) => ({
  id: Number(booking.id),
  tickets: Number(booking.tickets),
  totalPrice: Number(booking.totalPrice),
  bookedAt: new Date(booking.bookedAt).toISOString(),
  status: booking.status,
  event: toPublicEvent(event),
});

const book = async (req, res, next) => {
  try {
    const { booking, event } = await bookTickets(
      req.params.id,
      req.user.id,
      req.body.tickets
    );

    res.status(201).json({
      success: true,
      message: "Tickets booked successfully",
      data: {
        booking: toPublicBooking(booking, event),
      },
    });
  } catch (error) {
    next(error);
  }
};

const history = async (req, res, next) => {
  try {
    const bookings = await getUserBookings(req.user.id);

    res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully",
      data: {
        bookings: bookings.map((booking) =>
          toPublicBooking(booking, booking.event)
        ),
      },
    });
  } catch (error) {
    next(error);
  }
};

const cancel = async (req, res, next) => {
  try {
    const { booking, event } = await cancelBooking(
      req.params.id,
      req.user.id
    );

    res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      data: {
        booking: toPublicBooking(booking, event),
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  book,
  history,
  cancel,
};
