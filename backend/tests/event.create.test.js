/**
 * RED-stage integration tests for POST /api/events.
 *
 * Contract under test:
 *   - ADMIN-only, protected by authenticate + authorize("ADMIN")
 *   - required fields: eventCode, name, venue, category, dateTime,
 *     ticketPrice, availableSeats
 *   - ticketPrice is a positive number
 *   - availableSeats is a positive integer
 *   - dateTime is a valid future ISO date
 *   - eventCode is unique (409 on duplicates)
 *   - success returns only public event fields, never internal DB columns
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
const app = require("../src/app");

const EVENTS_URL = "/api/events";
const ADMIN_EMAIL = "event.admin@example.com";
const USER_EMAIL = "event.user@example.com";
const PASSWORD = "Password123";

const futureDateTime = () =>
  new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    .toISOString()
    .replace(/\.\d{3}Z$/, "Z");

const makePayload = (overrides = {}) => ({
  eventCode: "EVT-2026-001",
  name: "Stack Summit",
  venue: "Bhrikutimandap",
  category: "conference",
  dateTime: futureDateTime(),
  ticketPrice: 49.99,
  availableSeats: 120,
  ...overrides,
});

const signToken = (user) =>
  jwt.sign(
    { id: user.id, role: user.role },
    TEST_JWT_SECRET,
    { algorithm: "HS256", expiresIn: "1h" }
  );

const postEvent = (token, payload = makePayload()) => {
  const req = request(app).post(EVENTS_URL).send(payload);
  return token ? req.set("Authorization", `Bearer ${token}`) : req;
};

const expectCreatedEvent = (response, payload) => {
  expect(response.status).toBe(201);
  expect(response.headers["content-type"]).toMatch(/application\/json/);
  expect(response.body).toEqual({
    success: true,
    message: expect.any(String),
    data: {
      event: {
        id: expect.any(Number),
        eventCode: payload.eventCode,
        name: payload.name,
        venue: payload.venue,
        category: payload.category,
        dateTime: expect.any(String),
        ticketPrice: payload.ticketPrice,
        availableSeats: payload.availableSeats,
      },
    },
  });
  expect(new Date(response.body.data.event.dateTime).getTime()).toBe(
    new Date(payload.dateTime).getTime()
  );
};

const expectError = (response, statusCode) => {
  expect(response.status).toBe(statusCode);
  expect(response.body.success).toBe(false);
  expect(response.body.message).toEqual(expect.any(String));
};

describe("POST /api/events", () => {
  let admin;
  let user;
  let adminToken;
  let userToken;

  beforeAll(async () => {
    assertTestDatabaseName(sequelize.config.database);
    await sequelize.authenticate();
    await User.sync();
    await Event.sync();
  });

  beforeEach(async () => {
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
    await Event.destroy({ where: {} });
    await User.destroy({ where: {} });
    await sequelize.close();
  });

  it("allows an ADMIN to create an event", async () => {
    const payload = makePayload();

    const response = await postEvent(adminToken, payload);

    expectCreatedEvent(response, payload);
  });

  it("trims string inputs and ignores a client-supplied id", async () => {
    const payload = makePayload({
      id: 999999,
      eventCode: "  EVT-TRIM  ",
      name: "  Trimmed Event  ",
      venue: "  Trimmed Venue  ",
      category: "  concert  ",
    });
    const expectedPayload = {
      ...payload,
      eventCode: "EVT-TRIM",
      name: "Trimmed Event",
      venue: "Trimmed Venue",
      category: "concert",
    };

    const response = await postEvent(adminToken, payload);

    expectCreatedEvent(response, expectedPayload);
    expect(response.body.data.event.id).not.toBe(payload.id);
  });

  it("rejects whitespace-only required strings with HTTP 400", async () => {
    const response = await postEvent(
      adminToken,
      makePayload({ eventCode: "   " })
    );

    expectError(response, 400);
  });

  it("rejects a USER with HTTP 403", async () => {
    const response = await postEvent(userToken);

    expectError(response, 403);
  });

  it("rejects an unauthenticated request with HTTP 401", async () => {
    const response = await postEvent();

    expectError(response, 401);
  });

  it.each([
    "eventCode",
    "name",
    "venue",
    "category",
    "dateTime",
    "ticketPrice",
    "availableSeats",
  ])("returns HTTP 400 when %s is missing", async (field) => {
    const payload = makePayload();
    delete payload[field];

    const response = await postEvent(adminToken, payload);

    expectError(response, 400);
  });

  it("rejects a duplicate event code with HTTP 409", async () => {
    const firstPayload = makePayload({ eventCode: "EVT-DUPLICATE" });
    const firstResponse = await postEvent(adminToken, firstPayload);

    expect(firstResponse.status).toBe(201);

    const secondResponse = await postEvent(
      adminToken,
      makePayload({ eventCode: "EVT-DUPLICATE", name: "Another Event" })
    );

    expectError(secondResponse, 409);
    expect(secondResponse.body.message).toMatch(/event code/i);
  });

  it("returns only public event fields", async () => {
    const payload = makePayload();

    const response = await postEvent(adminToken, payload);

    expect(response.status).toBe(201);
    expect(Object.keys(response.body.data.event).sort()).toEqual([
      "availableSeats",
      "category",
      "dateTime",
      "eventCode",
      "id",
      "name",
      "ticketPrice",
      "venue",
    ]);
    expect(response.body.data.event).not.toHaveProperty("createdAt");
    expect(response.body.data.event).not.toHaveProperty("updatedAt");
  });

  it.each([0, -1])(
    "rejects a non-positive ticketPrice (%p) with HTTP 400",
    async (ticketPrice) => {
      const response = await postEvent(
        adminToken,
        makePayload({ ticketPrice })
      );

      expectError(response, 400);
    }
  );

  it.each([0, -1, 1.5])(
    "rejects invalid availableSeats (%p) with HTTP 400",
    async (availableSeats) => {
      const response = await postEvent(
        adminToken,
        makePayload({ availableSeats })
      );

      expectError(response, 400);
    }
  );

  it("rejects a past dateTime with HTTP 400", async () => {
    const dateTime = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

    const response = await postEvent(adminToken, makePayload({ dateTime }));

    expectError(response, 400);
  });
});
