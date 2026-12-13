const {
  listEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
} = require("../services/event.service");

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

const list = async (req, res, next) => {
  try {
    const events = await listEvents();

    res.status(200).json({
      success: true,
      message: "Events retrieved successfully",
      data: {
        events: events.map(toPublicEvent),
      },
    });
  } catch (error) {
    next(error);
  }
};

const getById = async (req, res, next) => {
  try {
    const event = await getEventById(req.params.id);

    res.status(200).json({
      success: true,
      message: "Event retrieved successfully",
      data: {
        event: toPublicEvent(event),
      },
    });
  } catch (error) {
    next(error);
  }
};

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

const update = async (req, res, next) => {
  try {
    const event = await updateEvent(req.params.id, req.body);

    res.status(200).json({
      success: true,
      message: "Event updated successfully",
      data: {
        event: toPublicEvent(event),
      },
    });
  } catch (error) {
    next(error);
  }
};

const remove = async (req, res, next) => {
  try {
    await deleteEvent(req.params.id);

    res.status(200).json({
      success: true,
      message: "Event deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  list,
  getById,
  create,
  update,
  remove,
};
