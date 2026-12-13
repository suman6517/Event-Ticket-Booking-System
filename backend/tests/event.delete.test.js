/**
 * RED-stage integration tests for DELETE /api/events/:id.
 *
 * Contract under test:
 *   - ADMIN-only, protected by authenticate + authorize("ADMIN")
 *   - ids are validated before the controller runs
 *   - successful deletion returns HTTP 200 with a clear message
 *   - the response does not expose deleted database records or internals
 *   - invalid ids return HTTP 400 and missing events return HTTP 404
 *   - a deleted event is no longer retrievable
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
const ADMIN_EMAIL = "event.delete.admin@example.com";
const USER_EMAIL = "event.delete.user@example.com";
const PASSWORD = "Password123";

const futureDateTime = () =>
  new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    .toISOString()
    .replace(/\.\d{3}Z$/, "Z");

const makeEventAttributes = (overrides = {}) => ({
  eventCode: "EVT-DELETE-001",
  name: "Delete Event",
  venue: "Kathmandu",
  category: "conference",
  dateTime: futureDateTime(),
  ticketPrice: 49.99,
  availableSeats: 100,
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

const deleteEvent = (id, token) => {
  const req = request(app).delete(`${EVENTS_URL}/${id}`);
  return token ? req.set("Authorization", `Bearer ${token}`) : req;
};

const getEvent = (id) => request(app).get(`${EVENTS_URL}/${id}`);

const expectError = (response, statusCode) => {
  expect(response.status).toBe(statusCode);
  expect(response.body).toEqual({
    success: false,
    message: expect.any(String),
  });
};

describe("DELETE /api/events/:id", () => {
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

  it("allows an ADMIN to delete an event", async () => {
    const event = await createEvent();

    const response = await deleteEvent(event.id, adminToken);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      message: expect.stringMatching(/deleted/i),
    });
    expect(response.body).not.toHaveProperty("data");
  });

  it("rejects a USER with HTTP 403", async () => {
    const event = await createEvent();

    const response = await deleteEvent(event.id, userToken);

    expectError(response, 403);
  });

  it("rejects a missing token with HTTP 401", async () => {
    const event = await createEvent();

    const response = await deleteEvent(event.id, null);

    expectError(response, 401);
  });

  it.each(["abc", "0", "-1", "1.5"])(
    "returns HTTP 400 for invalid id %p",
    async (id) => {
      const response = await deleteEvent(id, adminToken);

      expectError(response, 400);
    }
  );

  it("returns HTTP 404 when the event does not exist", async () => {
    const response = await deleteEvent(999999, adminToken);

    expectError(response, 404);
  });

  it("makes the deleted event no longer retrievable", async () => {
    const event = await createEvent();

    const deleteResponse = await deleteEvent(event.id, adminToken);
    const getResponse = await getEvent(event.id);

    expect(deleteResponse.status).toBe(200);
    expectError(getResponse, 404);
  });

  it("removes the deleted event from the event list", async () => {
    const deleted = await createEvent({ eventCode: "EVT-DELETE-ME" });
    const remaining = await createEvent({
      eventCode: "EVT-KEEP-ME",
      name: "Remaining Event",
    });

    const deleteResponse = await deleteEvent(deleted.id, adminToken);
    const listResponse = await request(app).get(EVENTS_URL);

    expect(deleteResponse.status).toBe(200);
    expect(listResponse.status).toBe(200);
    expect(listResponse.body.data.events).toEqual([
      expect.objectContaining({
        id: Number(remaining.id),
        eventCode: "EVT-KEEP-ME",
      }),
    ]);
  });
});
