import api from "./axios";

/**
 * Booking endpoints (backend/src/routes/booking.routes.js, mounted at /api).
 * Responses follow { success, message, data } and expose only public
 * booking/event fields — never user ids or internal columns.
 */

export const bookTickets = async (eventId, tickets) => {
  const response = await api.post(`/events/${eventId}/book`, { tickets });
  return response.data.data.booking;
};

export const listMyBookings = async ({ signal } = {}) => {
  const response = await api.get("/bookings/me", { signal });
  return response.data.data.bookings;
};

export const cancelBooking = async (bookingId) => {
  const response = await api.post(`/bookings/${bookingId}/cancel`);
  return response.data.data.booking;
};
