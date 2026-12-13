/**
 * RED-stage integration tests for GET /api/events/search.
 *
 * Contract under test:
 *   - the search endpoint is public and must be declared before /:id
 *   - name and venue support case-insensitive partial matching
 *   - category, date range, and price range filters can be combined with AND
 *   - date and price boundaries are inclusive
 *   - invalid filters and contradictory ranges return HTTP 400
 *   - results use the existing public event response shape
 *   - the existing GET /api/events endpoint remains functional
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
const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;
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

const EVENT_FIXTURES = [
  {
    eventCode: "EVT-SEARCH-JAVA-SUMMIT",
    name: "Java Summit",
    venue: "Kathmandu Convention Centre",
    category: "conference",
    daysFromNow: 5,
    ticketPrice: 50,
    availableSeats: 100,
  },
  {
    eventCode: "EVT-SEARCH-JS-WORKSHOP",
    name: "JavaScript Workshop",
    venue: "Pokhara Hall",
    category: "conference",
    daysFromNow: 10,
    ticketPrice: 100,
    availableSeats: 80,
  },
  {
    eventCode: "EVT-SEARCH-ROCK-CONCERT",
    name: "Rock Concert",
    venue: "Kathmandu Arena",
    category: "concert",
    daysFromNow: 15,
    ticketPrice: 75,
    availableSeats: 120,
  },
  {
    eventCode: "EVT-SEARCH-FOOTBALL",
    name: "Football Final",
    venue: "Dasharath Stadium",
    category: "sports",
    daysFromNow: 20,
    ticketPrice: 25,
    availableSeats: 200,
  },
  {
    eventCode: "EVT-SEARCH-HAMLET",
    name: "Hamlet",
    venue: "Theatre Village",
    category: "theatre",
    daysFromNow: 25,
    ticketPrice: 150,
    availableSeats: 60,
  },
  {
    eventCode: "EVT-SEARCH-JAVA-MEETUP",
    name: "Java Meetup",
    venue: "Lalitpur Hub",
    category: "conference",
    daysFromNow: 30,
    ticketPrice: 200,
    availableSeats: 40,
  },
];

const isoDaysFromNow = (days) =>
  new Date(Date.now() + days * DAY_IN_MILLISECONDS)
    .toISOString()
    .replace(/\.\d{3}Z$/, "Z");

const createEvent = ({ daysFromNow, ...attributes }) =>
  Event.create({
    ...attributes,
    dateTime: isoDaysFromNow(daysFromNow),
  });

const seedEvents = async () => {
  const events = [];

  for (const fixture of EVENT_FIXTURES) {
    events.push(await createEvent(fixture));
  }

  return events;
};

const searchEvents = (query = {}) =>
  request(app).get(`${EVENTS_URL}/search`).query(query);

const listEvents = () => request(app).get(EVENTS_URL);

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

const expectSearchResults = (response, expectedEvents) => {
  expect(response.status).toBe(200);
  expect(response.body.success).toBe(true);
  expect(response.body.message).toEqual(expect.any(String));
  expect(sortByEventCode(response.body.data.events)).toEqual(
    sortByEventCode(expectedEvents.map(toPublicEvent))
  );
};

const expectPublicFields = (event) => {
  expect(Object.keys(event).sort()).toEqual(PUBLIC_EVENT_FIELDS);
  expect(event).not.toHaveProperty("createdAt");
  expect(event).not.toHaveProperty("updatedAt");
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

describe("GET /api/events/search", () => {
  let events;

  beforeAll(async () => {
    assertTestDatabaseName(sequelize.config.database);
    await sequelize.authenticate();
    await Event.sync();
  });

  beforeEach(async () => {
    await Event.destroy({ where: {} });
    events = await seedEvents();
  });

  afterAll(async () => {
    await Event.destroy({ where: {} });
    await sequelize.close();
  });

  it("searches events by partial name", async () => {
    const response = await searchEvents({ name: "Java" });
    const expectedEvents = events.filter((event) =>
      event.name.includes("Java")
    );

    expectSearchResults(response, expectedEvents);
  });

  it("searches events by partial venue", async () => {
    const response = await searchEvents({ venue: "Kathmandu" });
    const expectedEvents = events.filter((event) =>
      event.venue.includes("Kathmandu")
    );

    expectSearchResults(response, expectedEvents);
  });

  it("filters events by category", async () => {
    const response = await searchEvents({ category: "conference" });
    const expectedEvents = events.filter(
      (event) => event.category === "conference"
    );

    expectSearchResults(response, expectedEvents);
  });

  it("filters events by startDate", async () => {
    const startDate = isoDaysFromNow(12);
    const response = await searchEvents({ startDate });
    const expectedEvents = events.filter(
      (event) =>
        new Date(event.dateTime).getTime() >= new Date(startDate).getTime()
    );

    expectSearchResults(response, expectedEvents);
  });

  it("filters events by endDate", async () => {
    const endDate = isoDaysFromNow(12);
    const response = await searchEvents({ endDate });
    const expectedEvents = events.filter(
      (event) =>
        new Date(event.dateTime).getTime() <= new Date(endDate).getTime()
    );

    expectSearchResults(response, expectedEvents);
  });

  it("filters events between startDate and endDate", async () => {
    const startDate = isoDaysFromNow(8);
    const endDate = isoDaysFromNow(22);
    const response = await searchEvents({ startDate, endDate });
    const expectedEvents = events.filter((event) => {
      const eventTime = new Date(event.dateTime).getTime();

      return (
        eventTime >= new Date(startDate).getTime() &&
        eventTime <= new Date(endDate).getTime()
      );
    });

    expectSearchResults(response, expectedEvents);
  });

  it("filters events by minimum ticket price", async () => {
    const response = await searchEvents({ minPrice: 75 });
    const expectedEvents = events.filter(
      (event) => Number(event.ticketPrice) >= 75
    );

    expectSearchResults(response, expectedEvents);
  });

  it("filters events by maximum ticket price", async () => {
    const response = await searchEvents({ maxPrice: 75 });
    const expectedEvents = events.filter(
      (event) => Number(event.ticketPrice) <= 75
    );

    expectSearchResults(response, expectedEvents);
  });

  it("filters events using both minimum and maximum prices", async () => {
    const response = await searchEvents({ minPrice: 60, maxPrice: 150 });
    const expectedEvents = events.filter((event) => {
      const price = Number(event.ticketPrice);

      return price >= 60 && price <= 150;
    });

    expectSearchResults(response, expectedEvents);
  });

  it("combines multiple filters using AND logic", async () => {
    const response = await searchEvents({
      name: "Java",
      venue: "Pokhara",
      category: "conference",
      startDate: isoDaysFromNow(8),
      endDate: isoDaysFromNow(12),
      minPrice: 90,
      maxPrice: 110,
    });
    const expectedEvents = events.filter(
      (event) => event.eventCode === "EVT-SEARCH-JS-WORKSHOP"
    );

    expectSearchResults(response, expectedEvents);
  });

  it("matches names case-insensitively", async () => {
    const response = await searchEvents({ name: "jAvA" });
    const expectedEvents = events.filter((event) =>
      event.name.toLowerCase().includes("java")
    );

    expectSearchResults(response, expectedEvents);
  });

  it("matches venues case-insensitively", async () => {
    const response = await searchEvents({ venue: "kAtHmAnDu" });
    const expectedEvents = events.filter((event) =>
      event.venue.toLowerCase().includes("kathmandu")
    );

    expectSearchResults(response, expectedEvents);
  });

  it("returns an empty array when nothing matches", async () => {
    const response = await searchEvents({ name: "Nonexistent Event" });

    expectSearchResults(response, []);
  });

  it("returns all events when no filters are supplied", async () => {
    const response = await searchEvents();

    expectSearchResults(response, events);
  });

  it("does not require authentication", async () => {
    const response = await searchEvents({ category: "concert" });
    const expectedEvents = events.filter(
      (event) => event.category === "concert"
    );

    expectSearchResults(response, expectedEvents);
  });

  it.each(["startDate", "endDate"])(
    "returns HTTP 400 for an invalid %s",
    async (field) => {
      const response = await searchEvents({ [field]: "not-a-date" });

      expectError(response, 400, new RegExp(field, "i"));
    }
  );

  it("returns HTTP 400 when startDate is after endDate", async () => {
    const response = await searchEvents({
      startDate: isoDaysFromNow(20),
      endDate: isoDaysFromNow(10),
    });

    expectError(response, 400, /startDate|endDate/i);
  });

  it.each(["minPrice", "maxPrice"])(
    "returns HTTP 400 for a negative %s",
    async (field) => {
      const response = await searchEvents({ [field]: -1 });

      expectError(response, 400, new RegExp(field, "i"));
    }
  );

  it("returns HTTP 400 when minPrice exceeds maxPrice", async () => {
    const response = await searchEvents({
      minPrice: 200,
      maxPrice: 100,
    });

    expectError(response, 400, /minPrice|maxPrice/i);
  });

  it.each(["minPrice", "maxPrice"])(
    "returns HTTP 400 for an invalid numeric %s",
    async (field) => {
      const response = await searchEvents({ [field]: "not-a-number" });

      expectError(response, 400, new RegExp(field, "i"));
    }
  );

  it("does not expose internal database fields", async () => {
    const response = await searchEvents();

    expect(response.status).toBe(200);
    expect(response.body.data.events).toHaveLength(events.length);
    response.body.data.events.forEach(expectPublicFields);
  });

  it("keeps the existing GET /api/events endpoint functional", async () => {
    const response = await listEvents();

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toEqual(expect.any(String));
    expect(sortByEventCode(response.body.data.events)).toEqual(
      sortByEventCode(events.map(toPublicEvent))
    );
  });
});
