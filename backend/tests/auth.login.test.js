/**
 * Integration tests for POST /api/auth/login.
 *
 * Success response contract:
 * {
 *   success: true,
 *   message: "...",
 *   data: {
 *     token: "<signed JWT>",
 *     user: { id, email, role }
 *   }
 * }
 *
 * JWT contract:
 * - signed with JWT_SECRET from the environment
 * - expires according to JWT_EXPIRES_IN
 * - payload contains id and role, never a password
 *
 * The test-only JWT secret is generated at runtime, so no secret is hardcoded.
 * JWT_EXPIRES_IN is set to 17m before the app is loaded so the expiry assertion
 * proves the environment value is actually used rather than a common default.
 *
 * The test database helper must be required before any model so that the
 * database name is validated and switched to event_booking_test first.
 */

const { sequelize, assertTestDatabaseName } = require("./helpers/testDatabase");

assertTestDatabaseName(sequelize.config.database);

const crypto = require("crypto");

const TEST_JWT_SECRET = crypto.randomBytes(32).toString("hex");
const TEST_JWT_EXPIRES_IN = "17m";
const TEST_JWT_EXPIRES_IN_SECONDS = 17 * 60;

process.env.JWT_SECRET = TEST_JWT_SECRET;
process.env.JWT_EXPIRES_IN = TEST_JWT_EXPIRES_IN;

const request = require("supertest");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const { User } = require("../src/models/User");
const app = require("../src/app");

const LOGIN_URL = "/api/auth/login";
const REGISTER_URL = "/api/auth/register";
const KNOWN_EMAIL = "login.user@example.com";
const KNOWN_PASSWORD = "Password123";
const UNKNOWN_EMAIL = "missing.user@example.com";
const WRONG_PASSWORD = "WrongPassword123";

const login = (overrides = {}) =>
  request(app)
    .post(LOGIN_URL)
    .send({ email: KNOWN_EMAIL, password: KNOWN_PASSWORD, ...overrides });

describe("POST /api/auth/login", () => {
  let knownUser;

  beforeAll(async () => {
    assertTestDatabaseName(sequelize.config.database);
    await sequelize.authenticate();
    await User.sync();
  });

  beforeEach(async () => {
    await User.destroy({ where: {} });

    const passwordHash = await bcrypt.hash(KNOWN_PASSWORD, 10);
    knownUser = await User.create({
      email: KNOWN_EMAIL,
      password: passwordHash,
      role: "USER",
    });
  });

  afterAll(async () => {
    await User.destroy({ where: {} });
    await sequelize.close();
  });

  it("logs in with valid credentials", async () => {
    const response = await login();

    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toMatch(/application\/json/);
    expect(response.body).toEqual(
      expect.objectContaining({
        success: true,
        message: expect.any(String),
        data: expect.objectContaining({
          token: expect.any(String),
          user: expect.objectContaining({
            id: knownUser.id,
            email: KNOWN_EMAIL,
            role: "USER",
          }),
        }),
      })
    );
    expect(response.body.data.user).not.toHaveProperty("password");
  });

  it("returns 401 for an unknown email", async () => {
    const response = await login({ email: UNKNOWN_EMAIL });

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toEqual(expect.any(String));
  });

  it("returns 401 for an incorrect password", async () => {
    const response = await login({ password: WRONG_PASSWORD });

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toEqual(expect.any(String));
  });

  it("returns 400 when the email is missing", async () => {
    const response = await request(app)
      .post(LOGIN_URL)
      .send({ password: KNOWN_PASSWORD });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toMatch(/email/i);
  });

  it("returns 400 when the email is invalid", async () => {
    const response = await login({ email: "not-an-email" });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toMatch(/email/i);
  });

  it("returns 400 when the password is missing", async () => {
    const response = await request(app)
      .post(LOGIN_URL)
      .send({ email: KNOWN_EMAIL });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toMatch(/password/i);
  });

  it("returns a JWT on success", async () => {
    const response = await login();
    expect(response.status).toBe(200);

    const token = response.body.data.token;

    expect(typeof token).toBe("string");
    expect(token.split(".")).toHaveLength(3);
  });

  it("returns a JWT with a valid signature", async () => {
    const response = await login();
    expect(response.status).toBe(200);

    const payload = jwt.verify(response.body.data.token, TEST_JWT_SECRET);

    expect(payload).toEqual(expect.any(Object));
  });

  it("includes the user id and role in the JWT payload", async () => {
    const response = await login();
    expect(response.status).toBe(200);

    const payload = jwt.verify(response.body.data.token, TEST_JWT_SECRET);

    expect(payload.id).toBe(knownUser.id);
    expect(payload.role).toBe("USER");
    expect(payload).not.toHaveProperty("password");
  });

  it("configures JWT expiry from the environment", async () => {
    const response = await login();
    expect(response.status).toBe(200);

    const payload = jwt.verify(response.body.data.token, TEST_JWT_SECRET);

    expect(payload.iat).toEqual(expect.any(Number));
    expect(payload.exp).toEqual(expect.any(Number));
    expect(payload.exp - payload.iat).toBe(TEST_JWT_EXPIRES_IN_SECONDS);
  });

  it("never returns the password hash", async () => {
    const response = await login();
    expect(response.status).toBe(200);

    const stored = await User.findByPk(knownUser.id);
    const serializedBody = JSON.stringify(response.body);

    expect(response.body.data.user).not.toHaveProperty("password");
    expect(serializedBody).not.toContain(stored.password);
    expect(serializedBody).not.toContain(KNOWN_PASSWORD);
    expect(serializedBody).not.toContain(TEST_JWT_SECRET);
  });

  it("uses the same generic error for unknown email and incorrect password", async () => {
    const unknownEmailResponse = await login({ email: UNKNOWN_EMAIL });
    const wrongPasswordResponse = await login({ password: WRONG_PASSWORD });

    expect(unknownEmailResponse.status).toBe(401);
    expect(wrongPasswordResponse.status).toBe(401);
    expect(unknownEmailResponse.body).toEqual(wrongPasswordResponse.body);
    expect(JSON.stringify(unknownEmailResponse.body)).not.toContain(UNKNOWN_EMAIL);
    expect(JSON.stringify(wrongPasswordResponse.body)).not.toContain(KNOWN_EMAIL);
  });

  it("keeps existing registration functionality working", async () => {
    const email = "register.still.works@example.com";
    const password = "Register123";

    const response = await request(app)
      .post(REGISTER_URL)
      .send({ email, password });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);

    const stored = await User.findOne({ where: { email } });
    expect(stored).not.toBeNull();
    expect(stored.role).toBe("USER");
  });
});
