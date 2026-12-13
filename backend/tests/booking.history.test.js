/**
 * RED-stage integration tests for GET /api/bookings/me.
 *
 * Contract under test:
 *   - authentication is required
 *   - only the authenticated user's bookings are returned
 *   - client-supplied user IDs are ignored
 *   - each booking includes event details, tickets, price snapshot, booking
 *     timestamp, and status
 *   - both confirmed and cancelled bookings are included
 *   - password hashes and internal fields are never exposed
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

const BOOKINGS_URL = "/api/bookings/me";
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

const makeEventAttributes = (overrides = {}) => ({
  eventCode: "EVT-HISTORY-001",
  name: "History Event",
  venue: "Pokhara",
  category: "concert",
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

const getMyBookings = (token) => {
  const req = request(app).get(BOOKINGS_URL);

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

const sortById = (bookings) =>
  [...bookings].sort((a, b) => Number(a.id) - Number(b.id));

describe("GET /api/bookings/me", () => {
  let owner;
  let otherUser;
  let ownerToken;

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
      email: "history.owner@example.com",
      password: passwordHash,
      role: "USER",
    });
    otherUser = await User.create({
      email: "history.other@example.com",
      password: passwordHash,
      role: "USER",
    });

    ownerToken = signToken(owner);
  });

  afterAll(async () => {
    await Booking.destroy({ where: {} });
    await Event.destroy({ where: {} });
    await User.destroy({ where: {} });
    await sequelize.close();
  });

  it("returns HTTP 200 and an empty array when the user has no bookings", async () => {
    const response = await getMyBookings(ownerToken);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      message: expect.any(String),
      data: {
        bookings: [],
      },
    });
  });

  it("returns multiple bookings with event details and both statuses", async () => {
    const firstEvent = await createEvent({
      eventCode: "EVT-HISTORY-001",
      ticketPrice: 49.99,
      availableSeats: 100,
    });
    const secondEvent = await createEvent({
      eventCode: "EVT-HISTORY-002",
      ticketPrice: 25,
      availableSeats: 50,
    });
    const confirmedBooking = await createBooking(firstEvent, owner, {
      tickets: 2,
      totalPrice: 99.98,
    });
    const cancelledBooking = await createBooking(secondEvent, owner, {
      tickets: 3,
      totalPrice: 75,
      status: "cancelled",
    });

    const response = await getMyBookings(ownerToken);
    const expectedBookings = sortById([
      toPublicBooking(confirmedBooking, firstEvent),
      toPublicBooking(cancelledBooking, secondEvent),
    ]);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toEqual(expect.any(String));
    expect(sortById(response.body.data.bookings)).toEqual(expectedBookings);
    response.body.data.bookings.forEach(expectPublicBooking);

    const statuses = response.body.data.bookings
      .map((booking) => booking.status)
      .sort();

    expect(statuses).toEqual(["cancelled", "confirmed"]);
  });

  it("returns only the logged-in user's bookings and excludes other users", async () => {
    const event = await createEvent();
    const ownBooking = await createBooking(event, owner);
    const otherBooking = await createBooking(event, otherUser);

    const response = await getMyBookings(ownerToken);
    const bookingIds = response.body.data.bookings.map((booking) =>
      Number(booking.id)
    );

    expect(response.status).toBe(200);
    expect(bookingIds).toContain(Number(ownBooking.id));
    expect(bookingIds).not.toContain(Number(otherBooking.id));
    expect(sortById(response.body.data.bookings)).toEqual([
      toPublicBooking(ownBooking, event),
    ]);
  });

  it("does not recalculate historical total price when the event price changes", async () => {
    const event = await createEvent({
      ticketPrice: 49.99,
      availableSeats: 100,
    });
    const booking = await createBooking(event, owner, {
      tickets: 2,
      totalPrice: 99.98,
    });

    await event.update({ ticketPrice: 999.99 });

    const response = await getMyBookings(ownerToken);
    const storedEvent = await Event.findByPk(event.id);

    expect(response.status).toBe(200);
    expect(response.body.data.bookings).toEqual([
      toPublicBooking(booking, storedEvent),
    ]);
    expect(response.body.data.bookings[0].totalPrice).toBe(99.98);
    expect(response.body.data.bookings[0].event.ticketPrice).toBe(999.99);
  });

  it("does not expose password hashes or internal booking fields", async () => {
    const event = await createEvent();
    await createBooking(event, owner);

    const response = await getMyBookings(ownerToken);

    expect(response.status).toBe(200);
    expect(response.body.data.bookings).toHaveLength(1);
    expectPublicBooking(response.body.data.bookings[0]);
    expect(JSON.stringify(response.body)).not.toMatch(/password/i);
    expect(response.body.data.bookings[0]).not.toHaveProperty("user");
    expect(response.body.data.bookings[0]).not.toHaveProperty("userId");
    expect(response.body.data.bookings[0]).not.toHaveProperty("eventId");
    expect(response.body.data.bookings[0]).not.toHaveProperty("createdAt");
    expect(response.body.data.bookings[0]).not.toHaveProperty("updatedAt");
  });

  it("ignores client-supplied user IDs in query, body, and headers", async () => {
    const event = await createEvent();
    const ownBooking = await createBooking(event, owner);
    const otherBooking = await createBooking(event, otherUser);

    const response = await request(app)
      .get(BOOKINGS_URL)
      .query({ userId: otherUser.id })
      .set("x-user-id", String(otherUser.id))
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ userId: otherUser.id });

    expect(response.status).toBe(200);
    expect(sortById(response.body.data.bookings)).toEqual([
      toPublicBooking(ownBooking, event),
    ]);
    expect(response.body.data.bookings).not.toContainEqual(
      expect.objectContaining({ id: Number(otherBooking.id) })
    );
  });

  it("returns HTTP 401 when authentication is missing", async () => {
    const response = await getMyBookings(null);

    expectError(response, 401);
  });
});
