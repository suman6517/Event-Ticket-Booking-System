/**
 * RED-stage integration tests for POST /api/events/:id/add-seats.
 *
 * Contract under test:
 *   - ADMIN-only, protected by authenticate + authorize("ADMIN")
 *   - the event id and seats body are validated before the controller runs
 *   - seats are added to the current availableSeats value, not used as a
 *     replacement value
 *   - unrelated event fields and existing bookings are never changed
 *   - the updated event is returned using the public event response shape
 *   - concurrent add-seat requests do not lose updates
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
const ADMIN_EMAIL = "event.addseats.admin@example.com";
const USER_EMAIL = "event.addseats.user@example.com";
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

const futureDateTime = () =>
  new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    .toISOString()
    .replace(/\.\d{3}Z$/, "Z");

const makeEventAttributes = (overrides = {}) => ({
  eventCode: "EVT-ADD-SEATS-001",
  name: "Add Seats Event",
  venue: "Kathmandu",
  category: "conference",
  dateTime: futureDateTime(),
  ticketPrice: 49.99,
  availableSeats: 100,
  ...overrides,
});

const createEvent = (overrides = {}, options = {}) =>
  Event.create(makeEventAttributes(overrides), options);

const createBooking = (event, user, overrides = {}) =>
  Booking.create({
    userId: user.id,
    eventId: event.id,
    tickets: 2,
    totalPrice: 99.98,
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

const addSeats = (id, token, payload) => {
  const req = request(app)
    .post(`${EVENTS_URL}/${id}/add-seats`)
    .send(payload);

  return token ? req.set("Authorization", `Bearer ${token}`) : req;
};

const toPublicEvent = (event, overrides = {}) => ({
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
  ...overrides,
});

const expectUpdatedEvent = (response, expectedEvent) => {
  expect(response.status).toBe(200);
  expect(response.body).toEqual({
    success: true,
    message: expect.any(String),
    data: {
      event: expectedEvent,
    },
  });
  expect(Object.keys(response.body.data.event).sort()).toEqual(
    PUBLIC_EVENT_FIELDS
  );
};

const expectError = (response, statusCode, messagePattern) => {
  expect(response.status).toBe(statusCode);
  expect(response.body).toEqual({
    success: false,
    message: expect.any(String),
  });

  if (messagePattern) {
    expect(response.body.message).toMatch(messagePattern);
  }
};

describe("POST /api/events/:id/add-seats", () => {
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

  it("allows an ADMIN to add seats and returns the updated event", async () => {
    const event = await createEvent({ availableSeats: 100 });

    const response = await addSeats(event.id, adminToken, { seats: 50 });

    expectUpdatedEvent(
      response,
      toPublicEvent(event, { availableSeats: 150 })
    );

    const storedEvent = await Event.findByPk(event.id);
    expect(Number(storedEvent.availableSeats)).toBe(150);
  });

  it("adds seats instead of replacing availableSeats with the request value", async () => {
    const event = await createEvent({ availableSeats: 100 });

    const response = await addSeats(event.id, adminToken, { seats: 25 });

    expectUpdatedEvent(
      response,
      toPublicEvent(event, { availableSeats: 125 })
    );
    expect(Number(response.body.data.event.availableSeats)).not.toBe(25);
  });

  it("preserves all other event fields", async () => {
    const event = await createEvent({
      eventCode: "EVT-ADD-SEATS-PRESERVE",
      name: "Preserved Event",
      venue: "Pokhara",
      category: "concert",
      ticketPrice: 75.5,
      availableSeats: 80,
    });

    const response = await addSeats(event.id, adminToken, { seats: 20 });

    expectUpdatedEvent(
      response,
      toPublicEvent(event, { availableSeats: 100 })
    );

    const storedEvent = await Event.findByPk(event.id);
    expect(storedEvent.eventCode).toBe(event.eventCode);
    expect(storedEvent.name).toBe(event.name);
    expect(storedEvent.venue).toBe(event.venue);
    expect(storedEvent.category).toBe(event.category);
    expect(new Date(storedEvent.dateTime).getTime()).toBe(
      new Date(event.dateTime).getTime()
    );
    expect(Number(storedEvent.ticketPrice)).toBe(
      Number(event.ticketPrice)
    );
  });

  it("allows an ADMIN to add seats to a sold-out event", async () => {
    const event = await createEvent(
      { eventCode: "EVT-ADD-SEATS-SOLD-OUT", availableSeats: 0 },
      { validate: false }
    );

    const response = await addSeats(event.id, adminToken, { seats: 20 });

    expectUpdatedEvent(
      response,
      toPublicEvent(event, { availableSeats: 20 })
    );
  });

  it("does not allow client-supplied event fields or ids to be modified", async () => {
    const event = await createEvent({
      eventCode: "EVT-ADD-SEATS-IMMUTABLE",
      name: "Immutable Event",
      venue: "Lalitpur",
      category: "theatre",
      ticketPrice: 49.99,
      availableSeats: 100,
    });

    const response = await addSeats(event.id, adminToken, {
      seats: 5,
      id: 999999,
      eventId: 999999,
      eventCode: "EVT-HACKED",
      name: "Hacked Event",
      venue: "Hacked Venue",
      category: "hacked",
      dateTime: futureDateTime(),
      ticketPrice: 9999,
      availableSeats: 9999,
      userId: 999999,
    });

    expectUpdatedEvent(
      response,
      toPublicEvent(event, { availableSeats: 105 })
    );
    expect(response.body.data.event.id).toBe(Number(event.id));
    expect(response.body.data.event.eventCode).toBe(event.eventCode);
    expect(response.body.data.event.name).toBe(event.name);
    expect(response.body.data.event.venue).toBe(event.venue);
    expect(response.body.data.event.category).toBe(event.category);
    expect(response.body.data.event.ticketPrice).toBe(
      Number(event.ticketPrice)
    );
  });

  it("does not change existing bookings", async () => {
    const event = await createEvent({ availableSeats: 100 });
    const booking = await createBooking(event, user);

    const response = await addSeats(event.id, adminToken, { seats: 30 });

    expectUpdatedEvent(
      response,
      toPublicEvent(event, { availableSeats: 130 })
    );

    const storedBooking = await Booking.findByPk(booking.id);
    expect(storedBooking).not.toBeNull();
    expect(Number(storedBooking.userId)).toBe(Number(booking.userId));
    expect(Number(storedBooking.eventId)).toBe(Number(booking.eventId));
    expect(Number(storedBooking.tickets)).toBe(Number(booking.tickets));
    expect(Number(storedBooking.totalPrice)).toBe(
      Number(booking.totalPrice)
    );
    expect(new Date(storedBooking.bookedAt).getTime()).toBe(
      new Date(booking.bookedAt).getTime()
    );
    expect(storedBooking.status).toBe(booking.status);
  });

  it("rejects a USER with HTTP 403", async () => {
    const event = await createEvent();

    const response = await addSeats(event.id, userToken, { seats: 10 });

    expectError(response, 403);
  });

  it("rejects a missing token with HTTP 401", async () => {
    const event = await createEvent();

    const response = await addSeats(event.id, null, { seats: 10 });

    expectError(response, 401);
  });

  it.each(["abc", "0", "-1", "1.5"])(
    "returns HTTP 400 for invalid event id %p",
    async (id) => {
      const response = await addSeats(id, adminToken, { seats: 10 });

      expectError(response, 400);
    }
  );

  it("returns HTTP 404 when the event does not exist", async () => {
    const response = await addSeats(999999, adminToken, { seats: 10 });

    expectError(response, 404, /event/i);
  });

  it("rejects a request without seats with HTTP 400", async () => {
    const event = await createEvent();

    const response = await addSeats(event.id, adminToken, {});

    expectError(response, 400, /seats/i);
  });

  it("rejects a request containing only internal fields with HTTP 400", async () => {
    const event = await createEvent();

    const response = await addSeats(event.id, adminToken, {
      id: 999999,
      eventCode: "EVT-HACKED",
      availableSeats: 9999,
    });

    expectError(response, 400, /seats/i);
  });

  it.each([0, -1, -50])(
    "rejects a non-positive seat count (%p) with HTTP 400",
    async (seats) => {
      const event = await createEvent();

      const response = await addSeats(event.id, adminToken, { seats });

      expectError(response, 400, /seats/i);
    }
  );

  it.each([1.5, 0.5, 10.25])(
    "rejects a fractional seat count (%p) with HTTP 400",
    async (seats) => {
      const event = await createEvent();

      const response = await addSeats(event.id, adminToken, { seats });

      expectError(response, 400, /seats/i);
    }
  );

  it.each(["abc", "", "1.5", null, true, [], {}])(
    "rejects invalid seat value %p with HTTP 400",
    async (seats) => {
      const event = await createEvent();

      const response = await addSeats(event.id, adminToken, { seats });

      expectError(response, 400, /seats/i);
    }
  );

  it("does not lose updates when add-seat requests run concurrently", async () => {
    const event = await createEvent({ availableSeats: 100 });

    const responses = await Promise.all([
      addSeats(event.id, adminToken, { seats: 10 }),
      addSeats(event.id, adminToken, { seats: 15 }),
    ]);

    expect(responses.map((response) => response.status)).toEqual([200, 200]);

    const storedEvent = await Event.findByPk(event.id);
    expect(Number(storedEvent.availableSeats)).toBe(125);
  });
});
