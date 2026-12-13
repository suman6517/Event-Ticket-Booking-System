/**
 * RED-stage integration tests for DELETE /api/events/:id when bookings exist.
 *
 * The production migrations add bookings foreign keys with ON DELETE
 * RESTRICT, so MySQL rejects deleting an event that still has bookings.
 * Contract under test:
 *   - deleting an event without bookings still returns HTTP 200 (unchanged)
 *   - deleting an event with confirmed OR cancelled bookings returns
 *     HTTP 409 with the exact conflict message below
 *   - the event and all of its bookings remain unchanged after a rejected
 *     deletion, and the owner's booking history stays accessible
 *   - USER receives HTTP 403 and a missing token receives HTTP 401
 *   - unrelated failures are not converted to 409 (404/400 stay 404/400)
 *
 * The database helper is required before any model so DB_NAME is switched to
 * event_booking_test before config/database is loaded. This suite relies on
 * the migrated test schema, which carries the RESTRICT foreign keys.
 */

const { sequelize, assertTestDatabaseName } = require("./helpers/testDatabase");

assertTestDatabaseName(sequelize.config.database);

const crypto = require("crypto");

const TEST_JWT_SECRET = crypto.randomBytes(32).toString("hex");

process.env.JWT_SECRET = TEST_JWT_SECRET;
process.env.JWT_EXPIRES_IN = "1h";

const request = require("supertest");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const { User } = require("../src/models/User");
const { Event } = require("../src/models/Event");
const { Booking } = require("../src/models/Booking");
const app = require("../src/app");

const EVENTS_URL = "/api/events";
const BOOKINGS_URL = "/api/bookings/me";
const ADMIN_EMAIL = "event.deletebookings.admin@example.com";
const USER_EMAIL = "event.deletebookings.user@example.com";
const PASSWORD = "Password123";
const CONFLICT_MESSAGE =
  "Cannot delete this event because existing bookings are associated with it.";
const PUBLIC_EVENT_FIELDS = [
  "availableSeats",
  "category",
  "dateTime",
  "eventCode",
  "id",
  "name",
  "ticketPrice",
  "venue",
];
const PUBLIC_BOOKING_FIELDS = [
  "bookedAt",
  "event",
  "id",
  "status",
  "tickets",
  "totalPrice",
];

const futureDateTime = () =>
  new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    .toISOString()
    .replace(/\.\d{3}Z$/, "Z");

const makeEventAttributes = (overrides = {}) => ({
  eventCode: "EVT-DELETE-BOOKINGS-001",
  name: "Deletable Event",
  venue: "Kathmandu",
  category: "conference",
  dateTime: futureDateTime(),
  ticketPrice: 49.99,
  availableSeats: 100,
  ...overrides,
});

const createEvent = (overrides = {}) =>
  Event.create(makeEventAttributes(overrides));

const createBooking = (event, user, overrides = {}) =>
  Booking.create({
    userId: user.id,
    eventId: event.id,
    tickets: 2,
    totalPrice: Number(event.ticketPrice) * 2,
    bookedAt: new Date(),
    status: "confirmed",
    ...overrides,
  });

const signToken = (user) =>
  jwt.sign(
    { id: user.id, role: user.role },
    TEST_JWT_SECRET,
    { algorithm: "HS256", expiresIn: "1h" }
  );

const deleteEventRequest = (id, token) => {
  const req = request(app).delete(`${EVENTS_URL}/${id}`);
  return token ? req.set("Authorization", `Bearer ${token}`) : req;
};

const getEvent = (id) => request(app).get(`${EVENTS_URL}/${id}`);

const getMyBookings = (token) =>
  request(app)
    .get(BOOKINGS_URL)
    .set("Authorization", `Bearer ${token}`);

const bookingSnapshot = (booking) => ({
  id: Number(booking.id),
  userId: Number(booking.userId),
  eventId: Number(booking.eventId),
  tickets: Number(booking.tickets),
  totalPrice: Number(booking.totalPrice),
  bookedAt: new Date(booking.bookedAt).getTime(),
  status: booking.status,
});

const toPublicEvent = (event) => ({
  id: Number(event.id),
  eventCode: event.eventCode,
  name: event.name,
  venue: event.venue,
  category: event.category,
  dateTime: new Date(event.dateTime).toISOString(),
  ticketPrice: Number(event.ticketPrice),
  availableSeats: Number(event.availableSeats),
});

const toPublicBooking = (booking, event) => ({
  id: Number(booking.id),
  tickets: Number(booking.tickets),
  totalPrice: Number(booking.totalPrice),
  bookedAt: new Date(booking.bookedAt).toISOString(),
  status: booking.status,
  event: toPublicEvent(event),
});

const expectConflict = (response) => {
  expect(response.status).toBe(409);
  expect(response.body).toEqual({
    success: false,
    message: CONFLICT_MESSAGE,
  });
  expect(response.body).not.toHaveProperty("data");
};

const expectError = (response, statusCode) => {
  expect(response.status).toBe(statusCode);
  expect(response.body).toEqual({
    success: false,
    message: expect.any(String),
  });
};

describe("DELETE /api/events/:id with existing bookings", () => {
  let admin;
  let user;
  let adminToken;
  let userToken;

  beforeAll(async () => {
    assertTestDatabaseName(sequelize.config.database);
    await sequelize.authenticate();
    await User.sync();
    await Event.sync();
    await Booking.sync();
  });

  beforeEach(async () => {
    // Bookings first: the RESTRICT foreign keys reject deleting parents
    // that still have booking rows.
    await Booking.destroy({ where: {} });
    await Event.destroy({ where: {} });
    await User.destroy({ where: {} });

    const passwordHash = await bcrypt.hash(PASSWORD, 10);

    admin = await User.create({
      email: ADMIN_EMAIL,
      password: passwordHash,
      role: "ADMIN",
    });
    user = await User.create({
      email: USER_EMAIL,
      password: passwordHash,
      role: "USER",
    });

    adminToken = signToken(admin);
    userToken = signToken(user);
  });

  afterAll(async () => {
    await Booking.destroy({ where: {} });
    await Event.destroy({ where: {} });
    await User.destroy({ where: {} });
    await sequelize.close();
  });

  it("still allows an ADMIN to delete an event without bookings", async () => {
    const event = await createEvent();

    const response = await deleteEventRequest(event.id, adminToken);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      message: expect.stringMatching(/deleted/i),
    });
    expect(response.body).not.toHaveProperty("data");

    const getResponse = await getEvent(event.id);
    expectError(getResponse, 404);
  });

  it("rejects deletion of an event with a confirmed booking with HTTP 409", async () => {
    const event = await createEvent();
    const booking = await createBooking(event, user);
    const before = bookingSnapshot(booking);

    const response = await deleteEventRequest(event.id, adminToken);

    expectConflict(response);

    const storedBooking = await Booking.findByPk(booking.id);
    expect(storedBooking).not.toBeNull();
    expect(bookingSnapshot(storedBooking)).toEqual(before);
  });

  it("rejects deletion of an event with a cancelled booking with HTTP 409", async () => {
    const event = await createEvent();
    const booking = await createBooking(event, user, {
      status: "cancelled",
    });
    const before = bookingSnapshot(booking);

    const response = await deleteEventRequest(event.id, adminToken);

    expectConflict(response);

    const storedBooking = await Booking.findByPk(booking.id);
    expect(storedBooking).not.toBeNull();
    expect(bookingSnapshot(storedBooking)).toEqual(before);
    expect(storedBooking.status).toBe("cancelled");
  });

  it("keeps the event retrievable after a rejected deletion", async () => {
    const event = await createEvent();
    await createBooking(event, user);

    const deleteResponse = await deleteEventRequest(event.id, adminToken);
    expectConflict(deleteResponse);

    const getResponse = await getEvent(event.id);
    expect(getResponse.status).toBe(200);
    expect(getResponse.body).toEqual({
      success: true,
      message: expect.any(String),
      data: {
        event: toPublicEvent(event),
      },
    });
    expect(Object.keys(getResponse.body.data.event).sort()).toEqual(
      PUBLIC_EVENT_FIELDS
    );
  });

  it("keeps booking history accessible after a rejected deletion", async () => {
    const event = await createEvent();
    const booking = await createBooking(event, user);

    const deleteResponse = await deleteEventRequest(event.id, adminToken);
    expectConflict(deleteResponse);

    const historyResponse = await getMyBookings(userToken);

    expect(historyResponse.status).toBe(200);
    expect(historyResponse.body.success).toBe(true);
    expect(historyResponse.body.data.bookings).toEqual([
      toPublicBooking(booking, event),
    ]);

    const [historyBooking] = historyResponse.body.data.bookings;
    expect(Object.keys(historyBooking).sort()).toEqual(PUBLIC_BOOKING_FIELDS);
    expect(historyBooking).not.toHaveProperty("userId");
    expect(historyBooking).not.toHaveProperty("eventId");
  });

  it("rejects a USER with HTTP 403 even when the event has bookings", async () => {
    const event = await createEvent();
    await createBooking(event, user);

    const response = await deleteEventRequest(event.id, userToken);

    expectError(response, 403);
  });

  it("rejects a missing token with HTTP 401 even when the event has bookings", async () => {
    const event = await createEvent();
    await createBooking(event, user);

    const response = await deleteEventRequest(event.id, null);

    expectError(response, 401);
  });

  it("still returns HTTP 404 for a nonexistent event instead of 409", async () => {
    const response = await deleteEventRequest(999999, adminToken);

    expectError(response, 404);
  });

  it("still returns HTTP 400 for an invalid event id instead of 409", async () => {
    const response = await deleteEventRequest("abc", adminToken);

    expectError(response, 400);
  });
});
