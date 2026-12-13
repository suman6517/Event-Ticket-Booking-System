/**
 * Unit tests for the reusable JWT authentication middleware.
 *
 * Contract under test:
 *   backend/src/middleware/authenticate.js
 *     - reads Authorization and requires "Bearer <token>"
 *     - verifies the token with process.env.JWT_SECRET
 *     - restricts accepted algorithms to HS256 (the login service algorithm)
 *     - attaches the verified payload to req.user
 *     - forwards an AppError(401) for every invalid request
 *
 * The test secret is random and exists only in this process. These tests do not
 * import Sequelize, the User model, or any database configuration.
 */

const crypto = require("crypto");
const express = require("express");
const request = require("supertest");
const jwt = require("jsonwebtoken");

const TEST_SECRET = crypto.randomBytes(32).toString("hex");
const WRONG_SECRET = crypto.randomBytes(32).toString("hex");

process.env.JWT_SECRET = TEST_SECRET;

const { authenticate } = require("../src/middleware/authenticate");
const {
  notFoundHandler,
  errorHandler,
} = require("../src/middleware/errorHandler");

const USER_ID = 42;
const USER_ROLE = "USER";
const TOKEN_PAYLOAD = { id: USER_ID, role: USER_ROLE };

const signToken = ({
  payload = TOKEN_PAYLOAD,
  secret = TEST_SECRET,
  options = {},
} = {}) =>
  jwt.sign(payload, secret, {
    algorithm: "HS256",
    expiresIn: "1h",
    ...options,
  });

const expiredToken = () =>
  jwt.sign(
    {
      ...TOKEN_PAYLOAD,
      exp: Math.floor(Date.now() / 1000) - 1,
    },
    TEST_SECRET,
    { algorithm: "HS256" }
  );

const createTestApp = (onAuthenticated) => {
  const app = express();
  app.get("/protected", authenticate, onAuthenticated);
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
};

const expectUnauthorized = (response) => {
  expect(response.status).toBe(401);
  expect(response.body.success).toBe(false);
  expect(response.body.message).toEqual(expect.any(String));
};

describe("authenticate middleware", () => {
  let app;
  let onAuthenticated;

  beforeEach(() => {
    onAuthenticated = jest.fn((req, res) => {
      res.status(200).json({
        success: true,
        user: req.user,
      });
    });
    app = createTestApp(onAuthenticated);
  });

  it("allows a valid Bearer token", async () => {
    const response = await request(app)
      .get("/protected")
      .set("Authorization", `Bearer ${signToken()}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });

  it("attaches the verified user id to req.user", async () => {
    const response = await request(app)
      .get("/protected")
      .set("Authorization", `Bearer ${signToken()}`);

    expect(response.status).toBe(200);
    expect(response.body.user.id).toBe(USER_ID);
  });

  it("attaches the verified role to req.user", async () => {
    const response = await request(app)
      .get("/protected")
      .set("Authorization", `Bearer ${signToken()}`);

    expect(response.status).toBe(200);
    expect(response.body.user.role).toBe(USER_ROLE);
  });

  it("rejects a missing Authorization header", async () => {
    const response = await request(app).get("/protected");

    expectUnauthorized(response);
  });

  it("rejects an empty Authorization header", async () => {
    const response = await request(app)
      .get("/protected")
      .set("Authorization", "");

    expectUnauthorized(response);
  });

  it("rejects an Authorization header without the Bearer prefix", async () => {
    const response = await request(app)
      .get("/protected")
      .set("Authorization", signToken());

    expectUnauthorized(response);
  });

  it("rejects a malformed Authorization header", async () => {
    const response = await request(app)
      .get("/protected")
      .set("Authorization", `Bearer ${signToken()} extra`);

    expectUnauthorized(response);
  });

  it("rejects an invalid JWT", async () => {
    const response = await request(app)
      .get("/protected")
      .set("Authorization", "Bearer invalid.jwt.value");

    expectUnauthorized(response);
  });

  it("rejects an expired JWT", async () => {
    const response = await request(app)
      .get("/protected")
      .set("Authorization", `Bearer ${expiredToken()}`);

    expectUnauthorized(response);
  });

  it("rejects a JWT signed with the wrong secret", async () => {
    const token = signToken({ secret: WRONG_SECRET });
    const response = await request(app)
      .get("/protected")
      .set("Authorization", `Bearer ${token}`);

    expectUnauthorized(response);
    expect(JSON.stringify(response.body)).not.toContain(token);
    expect(JSON.stringify(response.body)).not.toContain(TEST_SECRET);
  });

  it.each([
    [
      "HS384",
      () => signToken({ options: { algorithm: "HS384", expiresIn: "1h" } }),
    ],
    ["none", () => jwt.sign(TOKEN_PAYLOAD, "", { algorithm: "none" })],
  ])("rejects an unexpected signing algorithm (%s)", async (_label, makeToken) => {
    const response = await request(app)
      .get("/protected")
      .set("Authorization", `Bearer ${makeToken()}`);

    expectUnauthorized(response);
  });

  it("does not call next for invalid requests", async () => {
    await request(app)
      .get("/protected")
      .set("Authorization", "Bearer invalid.jwt.value");

    expect(onAuthenticated).not.toHaveBeenCalled();
  });

  it("calls next exactly once for a valid request", async () => {
    await request(app)
      .get("/protected")
      .set("Authorization", `Bearer ${signToken()}`);

    expect(onAuthenticated).toHaveBeenCalledTimes(1);
  });
});
