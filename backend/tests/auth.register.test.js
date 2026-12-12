/**
 * Integration tests for POST /api/auth/register.
 *
 * Password policy for registration:
 * - 8 to 72 characters
 * - at least one letter and at least one digit
 * The 72-character cap keeps inputs within bcrypt's practical input limit.
 *
 * Success response contract:
 * {
 *   success: true,
 *   message: "...",
 *   data: { user: { id, email, role } }
 * }
 *
 * Public registration always ignores any client-supplied role and creates a
 * USER. Admin creation is not part of this endpoint.
 *
 * The test database helper must be required before any model so that the
 * database name is validated and switched to event_booking_test first.
 */

const { sequelize, assertTestDatabaseName } = require("./helpers/testDatabase");

assertTestDatabaseName(sequelize.config.database);

const request = require("supertest");
const bcrypt = require("bcrypt");

const { User } = require("../src/models/User");
const app = require("../src/app");

const REGISTER_URL = "/api/auth/register";
const VALID_EMAIL = "new.user@example.com";
const VALID_PASSWORD = "SecurePass123";

const register = (overrides = {}) =>
  request(app)
    .post(REGISTER_URL)
    .send({ email: VALID_EMAIL, password: VALID_PASSWORD, ...overrides });

describe("POST /api/auth/register", () => {
  beforeAll(async () => {
    assertTestDatabaseName(sequelize.config.database);
    await sequelize.authenticate();
    await User.sync();
  });

  beforeEach(async () => {
    await User.destroy({ where: {} });
  });

  afterAll(async () => {
    await sequelize.close();
  });

  it("registers a new user successfully", async () => {
    const response = await register();

    expect(response.status).toBe(201);
    expect(response.headers["content-type"]).toMatch(/application\/json/);
    expect(response.body).toEqual(
      expect.objectContaining({
        success: true,
        message: expect.any(String),
        data: expect.objectContaining({
          user: expect.objectContaining({
            id: expect.any(Number),
            email: VALID_EMAIL,
            role: "USER",
          }),
        }),
      })
    );
    expect(response.body.data.user).not.toHaveProperty("password");
  });

  it("persists the registered user in the test database", async () => {
    const response = await register({ email: "persisted@example.com" });

    expect(response.status).toBe(201);

    const stored = await User.findOne({
      where: { email: "persisted@example.com" },
    });

    expect(stored).not.toBeNull();
    expect(stored.id).toBe(response.body.data.user.id);
    expect(stored.email).toBe("persisted@example.com");
    expect(stored.role).toBe("USER");
  });

  it("rejects a registration without an email", async () => {
    const response = await request(app)
      .post(REGISTER_URL)
      .send({ password: VALID_PASSWORD });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toMatch(/email/i);
  });

  it("rejects an invalid email", async () => {
    const response = await register({ email: "not-an-email" });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toMatch(/email/i);
  });

  it("rejects a registration without a password", async () => {
    const response = await request(app)
      .post(REGISTER_URL)
      .send({ email: VALID_EMAIL });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toMatch(/password/i);
  });

  it.each([
    ["shorter than 8 characters", "Ab1"],
    ["missing a digit", "OnlyLetters"],
    ["missing a letter", "12345678"],
    ["longer than 72 characters", `A1${"a".repeat(71)}`],
  ])("rejects a password that is %s", async (_description, password) => {
    const response = await register({ password });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toMatch(/password/i);
    expect(JSON.stringify(response.body)).not.toContain(password);
    await expect(User.count({ where: { email: VALID_EMAIL } })).resolves.toBe(0);
  });

  it("rejects a duplicate email with HTTP 409", async () => {
    const firstResponse = await register();
    expect(firstResponse.status).toBe(201);

    const duplicateResponse = await register();

    expect(duplicateResponse.status).toBe(409);
    expect(duplicateResponse.body.success).toBe(false);
    expect(duplicateResponse.body.message).toEqual(expect.any(String));
    await expect(User.count({ where: { email: VALID_EMAIL } })).resolves.toBe(1);
  });

  it("hashes the password before storage", async () => {
    const response = await register();
    expect(response.status).toBe(201);

    const stored = await User.findOne({ where: { email: VALID_EMAIL } });

    expect(stored.password).not.toBe(VALID_PASSWORD);
    expect(stored.password).toMatch(/^\$2[aby]\$\d{2}\$/);
    await expect(bcrypt.compare(VALID_PASSWORD, stored.password)).resolves.toBe(
      true
    );
  });

  it("never stores the raw password", async () => {
    const response = await register();
    expect(response.status).toBe(201);

    const stored = await User.findOne({ where: { email: VALID_EMAIL } });

    expect(stored.password).not.toBe(VALID_PASSWORD);
    expect(stored.password).not.toContain(VALID_PASSWORD);
  });

  it("ignores a client-supplied ADMIN role and creates a USER", async () => {
    const response = await register({ role: "ADMIN" });

    expect(response.status).toBe(201);
    expect(response.body.data.user.role).toBe("USER");

    const stored = await User.findOne({ where: { email: VALID_EMAIL } });
    expect(stored.role).toBe("USER");
  });

  it("never returns the password hash in the response", async () => {
    const response = await register();
    expect(response.status).toBe(201);

    const stored = await User.findOne({ where: { email: VALID_EMAIL } });
    const serializedBody = JSON.stringify(response.body);

    expect(response.body.data.user).not.toHaveProperty("password");
    expect(serializedBody).not.toContain(stored.password);
    expect(serializedBody).not.toContain(VALID_PASSWORD);
  });

  it("keeps the existing health endpoint functional", async () => {
    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      message: "Event Ticket Booking API is running",
    });
  });
});
