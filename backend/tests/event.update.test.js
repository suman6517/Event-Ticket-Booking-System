/**
 * RED-stage integration tests for PUT /api/events/:id.
 *
 * Contract under test:
 *   - ADMIN-only, protected by authenticate + authorize("ADMIN")
 *   - id and body are validated before the controller runs
 *   - supported fields may be updated partially
 *   - empty bodies and internal-only bodies are rejected
 *   - eventCode uniqueness is enforced, but an event may keep its own code
 *   - invalid dates, prices, and seat counts return HTTP 400
 *   - response exposes only public event fields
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
const ADMIN_EMAIL = "event.update.admin@example.com";
const USER_EMAIL = "event.update.user@example.com";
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
  eventCode: "EVT-UPDATE-001",
  name: "Original Event",
  venue: "Original Venue",
  category: "conference",
  dateTime: futureDateTime(),
  ticketPrice: 49.99,
  availableSeats: 100,
  ...overrides,
});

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

const createEvent = (overrides = {}) =>
  Event.create(makeEventAttributes(overrides));

const signToken = (user) =>
  jwt.sign(
    { id: user.id, role: user.role },
    TEST_JWT_SECRET,
    { algorithm: "HS256", expiresIn: "1h" }
  );

const putEvent = (id, token, payload) => {
  const req = request(app).put(`${EVENTS_URL}/${id}`).send(payload);
  return token ? req.set("Authorization", `Bearer ${token}`) : req;
};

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

const expectError = (response, statusCode) => {
  expect(response.status).toBe(statusCode);
  expect(response.body).toEqual({
    success: false,
    message: expect.any(String),
  });
};

describe("PUT /api/events/:id", () => {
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
    const admin = await User.create({
      email: ADMIN_EMAIL,
      password: passwordHash,
      role: "ADMIN",
    });
    const user = await User.create({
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

  it("allows an ADMIN to update all supported fields", async () => {
    const event = await createEvent();
    const updates = {
      eventCode: "EVT-UPDATED",
      name: "Updated Event",
      venue: "Updated Venue",
      category: "concert",
      dateTime: futureDateTime(),
      ticketPrice: 75.5,
      availableSeats: 80,
    };

    const response = await putEvent(event.id, adminToken, updates);

    expectUpdatedEvent(
      response,
      toPublicEvent(event, {
        ...updates,
        dateTime: new Date(updates.dateTime).toISOString(),
      })
    );
  });

  it("allows a partial update and preserves omitted fields", async () => {
    const event = await createEvent();

    const response = await putEvent(event.id, adminToken, {
      name: "Partially Updated",
      availableSeats: 25,
    });

    expectUpdatedEvent(
      response,
      toPublicEvent(event, {
        name: "Partially Updated",
        availableSeats: 25,
      })
    );
  });

  it("allows an event to keep its existing event code", async () => {
    const event = await createEvent({ eventCode: "EVT-KEEP" });

    const response = await putEvent(event.id, adminToken, {
      eventCode: "EVT-KEEP",
      name: "Renamed Event",
    });

    expectUpdatedEvent(
      response,
      toPublicEvent(event, { name: "Renamed Event" })
    );
  });

  it("rejects a USER with HTTP 403", async () => {
    const event = await createEvent();

    const response = await putEvent(event.id, userToken, {
      name: "Unauthorized Update",
    });

    expectError(response, 403);
  });

  it("rejects a missing token with HTTP 401", async () => {
    const event = await createEvent();

    const response = await putEvent(event.id, null, {
      name: "Unauthenticated Update",
    });

    expectError(response, 401);
  });

  it.each(["abc", "0", "-1", "1.5"])(
    "returns HTTP 400 for invalid id %p",
    async (id) => {
      const response = await putEvent(id, adminToken, {
        name: "Updated Event",
      });

      expectError(response, 400);
    }
  );

  it("returns HTTP 404 when the event does not exist", async () => {
    const response = await putEvent(999999, adminToken, {
      name: "Missing Event",
    });

    expectError(response, 404);
  });

  it("rejects a duplicate event code with HTTP 409", async () => {
    const target = await createEvent({ eventCode: "EVT-TARGET" });
    const other = await createEvent({ eventCode: "EVT-OTHER" });

    const response = await putEvent(target.id, adminToken, {
      eventCode: other.eventCode,
    });

    expectError(response, 409);
    expect(response.body.message).toMatch(/event code/i);
  });

  it.each([0, -1])(
    "rejects a non-positive ticketPrice (%p) with HTTP 400",
    async (ticketPrice) => {
      const event = await createEvent();

      const response = await putEvent(event.id, adminToken, { ticketPrice });

      expectError(response, 400);
    }
  );

  it.each([0, -1, 1.5])(
    "rejects invalid availableSeats (%p) with HTTP 400",
    async (availableSeats) => {
      const event = await createEvent();

      const response = await putEvent(event.id, adminToken, {
        availableSeats,
      });

      expectError(response, 400);
    }
  );

  it("rejects a past dateTime with HTTP 400", async () => {
    const event = await createEvent();
    const dateTime = new Date(
      Date.now() - 24 * 60 * 60 * 1000
    ).toISOString();

    const response = await putEvent(event.id, adminToken, { dateTime });

    expectError(response, 400);
  });

  it("rejects an empty update body with HTTP 400", async () => {
    const event = await createEvent();

    const response = await putEvent(event.id, adminToken, {});

    expectError(response, 400);
  });

  it("does not allow the event id to be changed", async () => {
    const event = await createEvent();

    const response = await putEvent(event.id, adminToken, {
      id: 999999,
      name: "Updated Without Changing Id",
    });

    expectUpdatedEvent(
      response,
      toPublicEvent(event, { name: "Updated Without Changing Id" })
    );
    expect(response.body.data.event.id).toBe(Number(event.id));
  });

  it("rejects a body containing only internal fields", async () => {
    const event = await createEvent();

    const response = await putEvent(event.id, adminToken, { id: 999999 });

    expectError(response, 400);
  });

  it("returns only public event fields", async () => {
    const event = await createEvent();

    const response = await putEvent(event.id, adminToken, {
      name: "Public Response Event",
    });

    expect(response.status).toBe(200);
    expect(Object.keys(response.body.data.event).sort()).toEqual(
      PUBLIC_EVENT_FIELDS
    );
    expect(response.body.data.event).not.toHaveProperty("createdAt");
    expect(response.body.data.event).not.toHaveProperty("updatedAt");
  });
});
