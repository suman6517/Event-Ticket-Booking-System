/**
 * RED-stage model contract tests for the Event entity.
 *
 * Assignment constraints:
 *   - each event has a unique event code
 *   - ticket price is a positive number
 *   - available seats are a positive whole number
 *   - events are not bookable after they start; the API contract for creation
 *     additionally requires a valid future date/time
 *
 * The database helper is required before the model so DB_NAME is switched to
 * event_booking_test before config/database is loaded. Validation uses
 * Model.build(...).validate(), so these tests do not write to MySQL.
 */

const { sequelize, assertTestDatabaseName } = require("./helpers/testDatabase");

assertTestDatabaseName(sequelize.config.database);

const { Event } = require("../src/models/Event");

const futureDateTime = () =>
  new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

const validAttributes = (overrides = {}) => ({
  eventCode: "EVT-1001",
  name: "Incubyte Conference",
  venue: "Kathmandu",
  category: "conference",
  dateTime: futureDateTime(),
  ticketPrice: 49.99,
  availableSeats: 120,
  ...overrides,
});

const getValidationErrorPaths = async (attributes) => {
  try {
    await Event.build(attributes).validate();
    return [];
  } catch (error) {
    return error.errors.map((detail) => detail.path);
  }
};

describe("Event model", () => {
  it("defines only the required event fields", () => {
    expect(Event).toBeDefined();
    expect(Object.keys(Event.getAttributes()).sort()).toEqual([
      "availableSeats",
      "category",
      "dateTime",
      "eventCode",
      "id",
      "name",
      "ticketPrice",
      "venue",
    ]);
  });

  it("defines id as an auto-generated primary key", () => {
    expect(Event.primaryKeyAttribute).toBe("id");
    expect(Event.getAttributes().id.autoIncrement).toBe(true);
  });

  it("declares eventCode as unique", () => {
    expect(Event.getAttributes().eventCode.unique).toBe(true);
  });

  it.each([
    "eventCode",
    "name",
    "venue",
    "category",
    "dateTime",
    "ticketPrice",
    "availableSeats",
  ])("requires %s", async (field) => {
    const attributes = validAttributes();
    delete attributes[field];

    const errorPaths = await getValidationErrorPaths(attributes);

    expect(errorPaths).toContain(field);
  });

  it("accepts a complete valid event", async () => {
    const event = Event.build(validAttributes());

    await expect(event.validate()).resolves.toBe(event);
  });

  it.each([0, -1, -10.5])(
    "rejects a non-positive ticketPrice (%p)",
    async (ticketPrice) => {
      const errorPaths = await getValidationErrorPaths(
        validAttributes({ ticketPrice })
      );

      expect(errorPaths).toContain("ticketPrice");
    }
  );

  it.each([0, -1, 1.5])(
    "rejects availableSeats that are not positive integers (%p)",
    async (availableSeats) => {
      const errorPaths = await getValidationErrorPaths(
        validAttributes({ availableSeats })
      );

      expect(errorPaths).toContain("availableSeats");
    }
  );

  it("rejects a past dateTime", async () => {
    const dateTime = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

    const errorPaths = await getValidationErrorPaths(
      validAttributes({ dateTime })
    );

    expect(errorPaths).toContain("dateTime");
  });

  it("rejects an invalid dateTime", async () => {
    const errorPaths = await getValidationErrorPaths(
      validAttributes({ dateTime: "not-a-date" })
    );

    expect(errorPaths).toContain("dateTime");
  });

  it("accepts a future dateTime", async () => {
    const event = Event.build(
      validAttributes({ dateTime: futureDateTime() })
    );

    await expect(event.validate()).resolves.toBe(event);
  });
});
