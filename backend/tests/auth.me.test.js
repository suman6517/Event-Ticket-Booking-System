/**
 * Integration tests for GET /api/auth/me.
 *
 * Expected contract:
 *   - requires a valid Bearer JWT via the existing authenticate middleware
 *   - loads the current user using the id from the verified JWT payload
 *   - returns only { id, email, role }
 *   - never returns the password hash
 *   - missing/invalid/expired tokens return 401
 *   - a deleted/nonexistent authenticated user returns 404
 *   - client-supplied ids in body/query/headers are ignored
 *
 * Success response convention:
 * {
 *   success: true,
 *   message: "...",
 *   data: { user: { id, email, role } }
 * }
 *
 * The test database helper must be required before any model so the database
 * name is validated and switched to event_booking_test first.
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
const app = require("../src/app");

const ME_URL = "/api/auth/me";
const REGISTER_URL = "/api/auth/register";
const LOGIN_URL = "/api/auth/login";
const USER_EMAIL = "me.user@example.com";
const ADMIN_EMAIL = "me.admin@example.com";
const PASSWORD = "Password123";

const signToken = (user, options = {}) =>
  jwt.sign({ id: user.id, role: user.role }, TEST_JWT_SECRET, {
    algorithm: "HS256",
    expiresIn: "1h",
    ...options,
  });

const signExpiredToken = (user) =>
  jwt.sign(
    {
      id: user.id,
      role: user.role,
      exp: Math.floor(Date.now() / 1000) - 1,
    },
    TEST_JWT_SECRET,
    { algorithm: "HS256" }
  );

const getMe = (token) => {
  const req = request(app).get(ME_URL);
  return token ? req.set("Authorization", `Bearer ${token}`) : req;
};

const expectCurrentUser = (response, user) => {
  expect(response.status).toBe(200);
  expect(response.headers["content-type"]).toMatch(/application\/json/);
  expect(response.body).toEqual({
    success: true,
    message: expect.any(String),
    data: {
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
      },
    },
  });
};

const expectUnauthorized = (response) => {
  expect(response.status).toBe(401);
  expect(response.body.success).toBe(false);
  expect(response.body.message).toEqual(expect.any(String));
};

describe("GET /api/auth/me", () => {
  let user;
  let admin;

  beforeAll(async () => {
    assertTestDatabaseName(sequelize.config.database);
    await sequelize.authenticate();
    await User.sync();
  });

  beforeEach(async () => {
    await User.destroy({ where: {} });

    const passwordHash = await bcrypt.hash(PASSWORD, 10);

    user = await User.create({
      email: USER_EMAIL,
      password: passwordHash,
      role: "USER",
    });

    admin = await User.create({
      email: ADMIN_EMAIL,
      password: passwordHash,
      role: "ADMIN",
    });
  });

  afterAll(async () => {
    await User.destroy({ where: {} });
    await sequelize.close();
  });

  it("returns the current user for a valid USER token", async () => {
    const response = await getMe(signToken(user));

    expectCurrentUser(response, user);
  });

  it("returns the current user for a valid ADMIN token", async () => {
    const response = await getMe(signToken(admin));

    expectCurrentUser(response, admin);
  });

  it("returns 401 when the token is missing", async () => {
    const response = await getMe();

    expectUnauthorized(response);
  });

  it("returns 401 for an invalid token", async () => {
    const response = await getMe("invalid.jwt.value");

    expectUnauthorized(response);
  });

  it("returns 401 for an expired token", async () => {
    const response = await getMe(signExpiredToken(user));

    expectUnauthorized(response);
  });

  it("returns 404 when the authenticated user no longer exists", async () => {
    const token = signToken(user);

    await user.destroy();

    const response = await getMe(token);

    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toMatch(/user/i);
  });

  it("returns only id, email and role", async () => {
    const response = await getMe(signToken(user));

    expect(response.status).toBe(200);
    expect(Object.keys(response.body.data.user).sort()).toEqual([
      "email",
      "id",
      "role",
    ]);
  });

  it("never returns the password hash", async () => {
    const stored = await User.findByPk(user.id);
    const response = await getMe(signToken(user));

    expect(response.status).toBe(200);

    const serializedBody = JSON.stringify(response.body);

    expect(response.body.data.user).not.toHaveProperty("password");
    expect(serializedBody).not.toContain(stored.password);
    expect(serializedBody).not.toContain(PASSWORD);
    expect(serializedBody).not.toContain(TEST_JWT_SECRET);
  });

  it("ignores user ids supplied in the body, query and headers", async () => {
    const response = await request(app)
      .get(ME_URL)
      .query({ id: admin.id, userId: admin.id })
      .set("Authorization", `Bearer ${signToken(user)}`)
      .set("x-user-id", String(admin.id))
      .set("user-id", String(admin.id))
      .send({ id: admin.id, userId: admin.id });

    expectCurrentUser(response, user);
  });

  it("keeps the existing registration endpoint working", async () => {
    const response = await request(app)
      .post(REGISTER_URL)
      .send({ email: "me.register@example.com", password: "Register123" });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
  });

  it("keeps the existing login endpoint working", async () => {
    const response = await request(app)
      .post(LOGIN_URL)
      .send({ email: USER_EMAIL, password: PASSWORD });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.token).toEqual(expect.any(String));
  });

  it("accepts a token issued by login", async () => {
    const loginResponse = await request(app)
      .post(LOGIN_URL)
      .send({ email: USER_EMAIL, password: PASSWORD });

    expect(loginResponse.status).toBe(200);

    const response = await getMe(loginResponse.body.data.token);

    expectCurrentUser(response, user);
  });
});
