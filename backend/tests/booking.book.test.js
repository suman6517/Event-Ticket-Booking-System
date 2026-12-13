/**
 * RED-stage integration tests for POST /api/events/:id/book.
 *
 * Contract under test:
 *   - any authenticated USER may book tickets
 *   - tickets are validated as a positive integer and limited by availability
 *   - the event must exist and must not have started
 *   - bookings store the user, event, ticket count, price snapshot, timestamp,
 *     and an initial status of "confirmed"
 *   - available seats decrease atomically
 *   - concurrent bookings cannot oversell an event
 *   - responses expose only public booking and event fields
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

const EVENTS_URL = "/api/events";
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
  eventCode: "EVT-BOOK-001",
  name: "Booking Event",
  venue: "Kathmandu",
  category: "conference",
  dateTime: futureDateTime(),
  ticketPrice: 49.99,
  availableSeats: 10,
  ...overrides,
});

const createEvent = (overrides = {}, options = {}) =>
  Event.create(makeEventAttributes(overrides), options);

const signToken = (user) =>
  jwt.sign(
    { id: user.id, role: user.role },
    TEST_JWT_SECRET,
    { algorithm: "HS256", expiresIn: "1h" }
  );

const bookEvent = (id, token, payload) => {
  const req = request(app)
    .post(`${EVENTS_URL}/${id}/book`)
    .send(payload);

  return token ? req.set("Authorization", `Bearer ${token}`) : req;
};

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
  expectPublicEvent(booking.event);
};

const expectError = (response, statusCode) => {
  expect(response.status).toBe(statusCode);
  expect(response.body).toEqual({
    success: false,
    message: expect.any(String),
  });
};

const expectNoBookingAndSeatsUnchanged = async (event, expectedSeats) => {
  const storedEvent = await Event.findByPk(event.id);

  expect(storedEvent.availableSeats).toBe(expectedSeats);
  expect(await Booking.count({ where: { eventId: event.id } })).toBe(0);
};

describe("POST /api/events/:id/book", () => {
  let user;
  let otherUser;
  let userToken;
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

    user = await User.create({
      email: "booking.user@example.com",
      password: passwordHash,
      role: "USER",
    });
    otherUser = await User.create({
      email: "booking.other@example.com",
      password: passwordHash,
      role: "USER",
    });

    userToken = signToken(user);
    otherUserToken = signToken(otherUser);
  });

  afterAll(async () => {
    await Booking.destroy({ where: {} });
    await Event.destroy({ where: {} });
    await User.destroy({ where: {} });
    await sequelize.close();
  });

  it("books tickets for the authenticated user and returns HTTP 201", async () => {
    const event = await createEvent({
      ticketPrice: 49.99,
      availableSeats: 10,
    });
    const before = Date.now();

    const response = await bookEvent(event.id, userToken, {
      tickets: 2,
      userId: otherUser.id,
    });

    const after = Date.now();
    const storedBooking = await Booking.findByPk(
      response.body.data.booking.id
    );
    const updatedEvent = await Event.findByPk(event.id);

    expect(response.status).toBe(201);
    expect(storedBooking).not.toBeNull();
    expect(storedBooking.userId).toBe(user.id);
    expect(storedBooking.eventId).toBe(event.id);
    expect(storedBooking.tickets).toBe(2);
    expect(Number(storedBooking.totalPrice)).toBe(99.98);
    expect(storedBooking.status).toBe("confirmed");
    expect(new Date(storedBooking.bookedAt).getTime()).toBeGreaterThanOrEqual(
      before - 2000
    );
    expect(new Date(storedBooking.bookedAt).getTime()).toBeLessThanOrEqual(
      after + 2000
    );
    expect(updatedEvent.availableSeats).toBe(8);
    expect(response.body).toEqual({
      success: true,
      message: expect.any(String),
      data: {
        booking: toPublicBooking(storedBooking, updatedEvent),
      },
    });
    expectPublicBooking(response.body.data.booking);
    expect(await Booking.count({ where: { eventId: event.id } })).toBe(1);
  });

  it("returns HTTP 401 when authentication is missing", async () => {
    const event = await createEvent();

    const response = await bookEvent(event.id, null, { tickets: 1 });

    expectError(response, 401);
    await expectNoBookingAndSeatsUnchanged(event, 10);
  });

  it.each(["abc", "0", "-1", "1.5"])(
    "returns HTTP 400 for invalid event id %p",
    async (id) => {
      const response = await bookEvent(id, userToken, { tickets: 1 });

      expectError(response, 400);
    }
  );

  it("returns HTTP 404 when the event does not exist", async () => {
    const response = await bookEvent(999999, userToken, { tickets: 1 });

    expectError(response, 404);
  });

  it("returns HTTP 400 when tickets are missing", async () => {
    const event = await createEvent();

    const response = await bookEvent(event.id, userToken, {});

    expectError(response, 400);
    await expectNoBookingAndSeatsUnchanged(event, 10);
  });

  it.each([0, -1, 1.5])(
    "returns HTTP 400 for invalid ticket quantity %p",
    async (tickets) => {
      const event = await createEvent();

      const response = await bookEvent(event.id, userToken, { tickets });

      expectError(response, 400);
      await expectNoBookingAndSeatsUnchanged(event, 10);
    }
  );

  it("rejects tickets exceeding available seats without changing seats", async () => {
    const event = await createEvent({ availableSeats: 3 });

    const response = await bookEvent(event.id, userToken, { tickets: 4 });

    expectError(response, 400);
    await expectNoBookingAndSeatsUnchanged(event, 3);
  });

  it("rejects bookings for sold-out events", async () => {
    // Bypass only the model's positive-seat validation to model a sold-out event.
    const event = await createEvent(
      { availableSeats: 0 },
      { validate: false }
    );

    const response = await bookEvent(event.id, userToken, { tickets: 1 });

    expectError(response, 400);
    await expectNoBookingAndSeatsUnchanged(event, 0);
  });

  it("rejects bookings for past or already-started events", async () => {
    // Bypass only the model's future-date validation to model time passing.
    const event = await createEvent(
      { dateTime: pastDateTime() },
      { validate: false }
    );

    const response = await bookEvent(event.id, userToken, { tickets: 1 });

    expectError(response, 400);
    await expectNoBookingAndSeatsUnchanged(event, 10);
  });

  it("does not oversell when two users book the last seats concurrently", async () => {
    const event = await createEvent({
      availableSeats: 3,
      ticketPrice: 50,
    });

    const [firstResponse, secondResponse] = await Promise.all([
      bookEvent(event.id, userToken, { tickets: 2 }),
      bookEvent(event.id, otherUserToken, { tickets: 2 }),
    ]);
    const responses = [firstResponse, secondResponse];

    expect(responses.map((response) => response.status).sort((a, b) => a - b))
      .toEqual([201, 400]);

    const successfulResponse = responses.find(
      (response) => response.status === 201
    );
    const failedResponse = responses.find(
      (response) => response.status === 400
    );

    expectError(failedResponse, 400);

    const updatedEvent = await Event.findByPk(event.id);
    const bookings = await Booking.findAll({
      where: { eventId: event.id },
    });

    expect(updatedEvent.availableSeats).toBe(1);
    expect(bookings).toHaveLength(1);
    expect(bookings[0].tickets).toBe(2);
    expect(successfulResponse.body.data.booking.id).toBe(
      Number(bookings[0].id)
    );
  });
});
