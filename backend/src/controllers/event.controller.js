const { toPublicEvent } = require("../mappers/event.mapper");
const {
  listEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
  addSeatsToEvent,
  searchEvents,
} = require("../services/event.service");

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

const search = async (req, res, next) => {
  try {
    const events = await searchEvents(req.query);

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

const addSeats = async (req, res, next) => {
  try {
    const event = await addSeatsToEvent(req.params.id, req.body.seats);

    res.status(200).json({
      success: true,
      message: "Seats added successfully",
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
  search,
  addSeats,
};
