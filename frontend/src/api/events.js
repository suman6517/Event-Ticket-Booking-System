import api from "./axios";

/**
 * Event discovery endpoints (backend/src/routes/event.routes.js).
 * List/search return { data: { events } }; detail returns { data: { event } }.
 * These helpers unwrap the payload; thrown errors keep the Axios shape so
 * callers can read status/message via utils/apiError.
 */

export const listEvents = async ({ signal } = {}) => {
  const response = await api.get("/events", { signal });
  return response.data.data.events;
};

export const searchEvents = async (filters = {}, { signal } = {}) => {
  const params = {};

  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== null && value !== "") {
      params[key] = value;
    }
  }

  const response = await api.get("/events/search", { params, signal });
  return response.data.data.events;
};

export const getEventById = async (id, { signal } = {}) => {
  const response = await api.get(`/events/${id}`, { signal });
  return response.data.data.event;
};

export const createEvent = async (payload) => {
  const response = await api.post("/events", payload);
  return response.data.data.event;
};

export const updateEvent = async (id, payload) => {
  const response = await api.put(`/events/${id}`, payload);
  return response.data.data.event;
};

export const deleteEvent = async (id) => {
  const response = await api.delete(`/events/${id}`);
  return response.data;
};

export const addSeatsToEvent = async (id, seats) => {
  const response = await api.post(`/events/${id}/add-seats`, { seats });
  return response.data.data.event;
};

/** True when any supported search filter carries a value. */
export const hasActiveFilters = (filters = {}) =>
  Object.values(filters).some(
    (value) => value !== undefined && value !== null && value !== "",
  );
