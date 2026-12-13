/**
 * RED-stage integration tests for the public event read APIs.
 *
 * Contract under test:
 *   - GET /api/events is public and returns all events as data.events
 *   - GET /api/events/:id is public and returns data.event
 *   - invalid ids return HTTP 400
 *   - missing events return HTTP 404
 *   - responses expose only public event fields
 *
 * The database helper is required before any model so DB_NAME is switched to
 * event_booking_test before config/database is loaded.
 */

const { sequelize, assertTestDatabaseName } = require("./helpers/testDatabase");

assertTestDatabaseName(sequelize.config.database);

const request = require("supertest");

const { Event } = require("../src/models/Event");
const app = require("../src/app");

const EVENTS_URL = "/api/events";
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
  eventCode: "EVT-READ-001",
  name: "Read Event",
  venue: "Kathmandu",
  category: "conference",
  dateTime: futureDateTime(),
  ticketPrice: 49.99,
  availableSeats: 100,
  ...overrides,
});

const toPublicEvent = (event) => ({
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
});

const sortByEventCode = (events) =>
  [...events].sort((left, right) =>
    left.eventCode.localeCompare(right.eventCode)
  );

const expectPublicFields = (event) => {
  expect(Object.keys(event).sort()).toEqual(PUBLIC_EVENT_FIELDS);
  expect(event).not.toHaveProperty("createdAt");
  expect(event).not.toHaveProperty("updatedAt");
};

const expectError = (response, statusCode) => {
  expect(response.status).toBe(statusCode);
  expect(response.body).toEqual({
    success: false,
    message: expect.any(String),
  });
};

describe("Public event read APIs", () => {
  beforeAll(async () => {
    assertTestDatabaseName(sequelize.config.database);
    await sequelize.authenticate();
    await Event.sync();
  });

  beforeEach(async () => {
    await Event.destroy({ where: {} });
  });

  afterAll(async () => {
    await Event.destroy({ where: {} });
    await sequelize.close();
  });

  describe("GET /api/events", () => {
    it("returns an empty array when no events exist", async () => {
      const response = await request(app).get(EVENTS_URL);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        success: true,
        message: expect.any(String),
        data: {
          events: [],
        },
      });
    });

    it("returns all events without authentication", async () => {
      const first = await Event.create(
        makeEventAttributes({ eventCode: "EVT-READ-A" })
      );
      const second = await Event.create(
        makeEventAttributes({
          eventCode: "EVT-READ-B",
          name: "Second Event",
          venue: "Pokhara",
          category: "concert",
        })
      );

      const response = await request(app).get(EVENTS_URL);
      const expectedEvents = sortByEventCode([
        toPublicEvent(first),
        toPublicEvent(second),
      ]);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toEqual(expect.any(String));
      expect(sortByEventCode(response.body.data.events)).toEqual(
        expectedEvents
      );
    });

    it("returns only public event fields", async () => {
      await Event.create(makeEventAttributes());

      const response = await request(app).get(EVENTS_URL);

      expect(response.status).toBe(200);
      expect(response.body.data.events).toHaveLength(1);
      expectPublicFields(response.body.data.events[0]);
    });
  });

  describe("GET /api/events/:id", () => {
    it("returns the requested event without authentication", async () => {
      await Event.create(makeEventAttributes({ eventCode: "EVT-OTHER" }));
      const target = await Event.create(
        makeEventAttributes({
          eventCode: "EVT-TARGET",
          name: "Target Event",
          venue: "Lalitpur",
          category: "theatre",
        })
      );

      const response = await request(app).get(`${EVENTS_URL}/${target.id}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        success: true,
        message: expect.any(String),
        data: {
          event: toPublicEvent(target),
        },
      });
      expectPublicFields(response.body.data.event);
    });

    it.each(["abc", "0", "-1", "1.5"])(
      "returns HTTP 400 for invalid id %p",
      async (id) => {
        const response = await request(app).get(`${EVENTS_URL}/${id}`);

        expectError(response, 400);
      }
    );

    it("returns HTTP 404 when the event does not exist", async () => {
      const response = await request(app).get(`${EVENTS_URL}/999999`);

      expectError(response, 404);
    });
  });
});
