const { createEvent } = require("../services/event.service");

/**
 * Maps a persisted event to the public API shape.
 *
 * DECIMAL values are returned as strings by MySQL, so ticketPrice is
 * normalized to a JSON number. Internal database fields are never exposed.
 */
const toPublicEvent = (event) => ({
  id: Number(event.id),
  eventCode: event.eventCode,
  name: event.name,
  venue: event.venue,
  category: event.category,
  dateTime:
    event.dateTime instanceof Date
      ? event.dateTime.toISOString()
      : event.dateTime,
  ticketPrice: Number(event.ticketPrice),
  availableSeats: Number(event.availableSeats),
});

const create = async (req, res, next) => {
  try {
    const event = await createEvent(req.body);

    res.status(201).json({
      success: true,
      message: "Event created successfully",
      data: {
        event: toPublicEvent(event),
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  create,
};
