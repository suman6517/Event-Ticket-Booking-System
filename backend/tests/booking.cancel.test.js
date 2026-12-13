/**
 * RED-stage integration tests for POST /api/bookings/:id/cancel.
 *
 * Contract under test:
 *   - authentication is required
 *   - only the booking owner may cancel
 *   - cancellation changes status to "cancelled" and keeps the booking record
 *   - the event's available seats are restored exactly once
 *   - already-cancelled bookings and events that have started are rejected
 *   - status changes and seat restoration are atomic and concurrency-safe
 *   - responses expose only public booking and event fields
 *   - cancelled bookings remain visible in booking history
 *
 * The database helper is required before any model so DB_NAME is switched to
 * event_booking_test before config/database is loaded.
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

const BOOKINGS_URL = "/api/bookings";
const PASSWORD = "Password123";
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

const pastDateTime = () =>
  new Date(Date.now() - 24 * 60 * 60 * 1000)
    .toISOString()
    .replace(/\.\d{3}Z$/, "Z");

const makeEventAttributes = (overrides = {}) => ({
  eventCode: "EVT-CANCEL-001",
  name: "Cancellation Event",
  venue: "Lalitpur",
  category: "sports",
  dateTime: futureDateTime(),
  ticketPrice: 49.99,
  availableSeats: 8,
  ...overrides,
});

const createEvent = (overrides = {}, options = {}) =>
  Event.create(makeEventAttributes(overrides), options);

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

const cancelBooking = (id, token) => {
  const req = request(app).post(`${BOOKINGS_URL}/${id}/cancel`);

  return token ? req.set("Authorization", `Bearer ${token}`) : req;
};

const getMyBookings = (token) =>
  request(app)
    .get(`${BOOKINGS_URL}/me`)
    .set("Authorization", `Bearer ${token}`);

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

const expectPublicEvent = (event) => {
  expect(Object.keys(event).sort()).toEqual(PUBLIC_EVENT_FIELDS);
  expect(event).not.toHaveProperty("createdAt");
  expect(event).not.toHaveProperty("updatedAt");
};

const expectPublicBooking = (booking) => {
  expect(Object.keys(booking).sort()).toEqual(PUBLIC_BOOKING_FIELDS);
  expect(booking).not.toHaveProperty("userId");
  expect(booking).not.toHaveProperty("eventId");
  expect(booking).not.toHaveProperty("createdAt");
  expect(booking).not.toHaveProperty("updatedAt");
  expectPublicEvent(booking.event);
};

const expectError = (response, statusCode) => {
  expect(response.status).toBe(statusCode);
  expect(response.body).toEqual({
    success: false,
    message: expect.any(String),
  });
};

const expectBookingState = async (booking, expectedStatus) => {
  const storedBooking = await Booking.findByPk(booking.id);

  expect(storedBooking).not.toBeNull();
  expect(storedBooking.status).toBe(expectedStatus);

  return storedBooking;
};

describe("POST /api/bookings/:id/cancel", () => {
  let owner;
  let otherUser;
  let ownerToken;
  let otherUserToken;

  beforeAll(async () => {
    assertTestDatabaseName(sequelize.config.database);
    await sequelize.authenticate();
    await User.sync();
    await Event.sync();
    await Booking.sync();
  });

  beforeEach(async () => {
    await Booking.destroy({ where: {} });
    await Event.destroy({ where: {} });
    await User.destroy({ where: {} });

    const passwordHash = await bcrypt.hash(PASSWORD, 10);

    owner = await User.create({
      email: "cancel.owner@example.com",
      password: passwordHash,
      role: "USER",
    });
    otherUser = await User.create({
      email: "cancel.other@example.com",
      password: passwordHash,
      role: "USER",
    });

    ownerToken = signToken(owner);
    otherUserToken = signToken(otherUser);
  });

  afterAll(async () => {
    await Booking.destroy({ where: {} });
    await Event.destroy({ where: {} });
    await User.destroy({ where: {} });
    await sequelize.close();
  });

  it("allows the owner to cancel a confirmed booking before the event starts", async () => {
    const event = await createEvent({ availableSeats: 8 });
    const booking = await createBooking(event, owner, {
      tickets: 2,
      totalPrice: 99.98,
    });

    const response = await cancelBooking(booking.id, ownerToken);
    const storedBooking = await expectBookingState(booking, "cancelled");
    const storedEvent = await Event.findByPk(event.id);

    expect(response.status).toBe(200);
    expect(storedEvent.availableSeats).toBe(10);
    expect(response.body).toEqual({
      success: true,
      message: expect.any(String),
      data: {
        booking: toPublicBooking(storedBooking, storedEvent),
      },
    });
    expectPublicBooking(response.body.data.booking);
    expect(await Booking.count({ where: { id: booking.id } })).toBe(1);
  });

  it("returns HTTP 403 when another user tries to cancel the booking", async () => {
    const event = await createEvent({ availableSeats: 8 });
    const booking = await createBooking(event, owner);

    const response = await cancelBooking(booking.id, otherUserToken);
    const storedEvent = await Event.findByPk(event.id);

    expectError(response, 403);
    await expectBookingState(booking, "confirmed");
    expect(storedEvent.availableSeats).toBe(8);
  });

  it("returns HTTP 401 when authentication is missing", async () => {
    const event = await createEvent({ availableSeats: 8 });
    const booking = await createBooking(event, owner);

    const response = await cancelBooking(booking.id, null);
    const storedEvent = await Event.findByPk(event.id);

    expectError(response, 401);
    await expectBookingState(booking, "confirmed");
    expect(storedEvent.availableSeats).toBe(8);
  });

  it.each(["abc", "0", "-1", "1.5"])(
    "returns HTTP 400 for invalid booking id %p",
    async (id) => {
      const response = await cancelBooking(id, ownerToken);

      expectError(response, 400);
    }
  );

  it("returns HTTP 404 when the booking does not exist", async () => {
    const response = await cancelBooking(999999, ownerToken);

    expectError(response, 404);
  });

  it("rejects an already-cancelled booking without restoring seats again", async () => {
    const event = await createEvent({ availableSeats: 10 });
    const booking = await createBooking(event, owner, {
      status: "cancelled",
    });

    const response = await cancelBooking(booking.id, ownerToken);
    const storedEvent = await Event.findByPk(event.id);

    expectError(response, 400);
    await expectBookingState(booking, "cancelled");
    expect(storedEvent.availableSeats).toBe(10);
  });

  it("does not restore seats twice when the same booking is cancelled twice", async () => {
    const event = await createEvent({ availableSeats: 8 });
    const booking = await createBooking(event, owner, {
      tickets: 2,
    });

    const firstResponse = await cancelBooking(booking.id, ownerToken);
    const eventAfterFirstCancel = await Event.findByPk(event.id);
    const secondResponse = await cancelBooking(booking.id, ownerToken);
    const eventAfterSecondCancel = await Event.findByPk(event.id);

    expect(firstResponse.status).toBe(200);
    expect(eventAfterFirstCancel.availableSeats).toBe(10);
    expectError(secondResponse, 400);
    await expectBookingState(booking, "cancelled");
    expect(eventAfterSecondCancel.availableSeats).toBe(10);
  });

  it("rejects cancellation after the event has started", async () => {
    // Bypass only the model's future-date validation to model time passing.
    const event = await createEvent(
      { dateTime: pastDateTime() },
      { validate: false }
    );
    const booking = await createBooking(event, owner, {
      tickets: 2,
    });

    const response = await cancelBooking(booking.id, ownerToken);
    const storedEvent = await Event.findByPk(event.id);

    expectError(response, 400);
    await expectBookingState(booking, "confirmed");
    expect(storedEvent.availableSeats).toBe(8);
  });

  it("restores seats only once when cancellation requests race", async () => {
    const event = await createEvent({ availableSeats: 8 });
    const booking = await createBooking(event, owner, {
      tickets: 2,
    });

    const [firstResponse, secondResponse] = await Promise.all([
      cancelBooking(booking.id, ownerToken),
      cancelBooking(booking.id, ownerToken),
    ]);
    const responses = [firstResponse, secondResponse];

    expect(responses.map((response) => response.status).sort((a, b) => a - b))
      .toEqual([200, 400]);

    const failedResponse = responses.find(
      (response) => response.status === 400
    );
    const storedBooking = await expectBookingState(booking, "cancelled");
    const storedEvent = await Event.findByPk(event.id);

    expectError(failedResponse, 400);
    expect(storedEvent.availableSeats).toBe(10);
    expect(await Booking.count({ where: { id: booking.id } })).toBe(1);
    expect(
      toPublicBooking(storedBooking, storedEvent)
    ).toEqual(
      expect.objectContaining({
        id: Number(booking.id),
        status: "cancelled",
      })
    );
  });

  it("keeps cancelled bookings visible in booking history", async () => {
    const event = await createEvent({ availableSeats: 8 });
    const booking = await createBooking(event, owner, {
      tickets: 2,
    });

    const cancelResponse = await cancelBooking(booking.id, ownerToken);
    const storedBooking = await Booking.findByPk(booking.id);
    const storedEvent = await Event.findByPk(event.id);
    const historyResponse = await getMyBookings(ownerToken);

    expect(cancelResponse.status).toBe(200);
    expect(historyResponse.status).toBe(200);
    expect(historyResponse.body).toEqual({
      success: true,
      message: expect.any(String),
      data: {
        bookings: [toPublicBooking(storedBooking, storedEvent)],
      },
    });
    expect(historyResponse.body.data.bookings[0].status).toBe("cancelled");
    expectPublicBooking(historyResponse.body.data.bookings[0]);
  });
});
