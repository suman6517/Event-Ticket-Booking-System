/**
 * Tests for the centralized error-handling system.
 *
 * Contract under test:
 *   backend/src/errors/AppError.js
 *     - AppError extends Error, accepting (message, statusCode = 500)
 *   backend/src/middleware/errorHandler.js
 *     - notFoundHandler: forwards a 404 AppError for unmatched routes
 *     - errorHandler: responds with { success: false, message } and the
 *       appropriate status, hiding internal details in production
 *
 * Test-only Express apps are used for route/error scenarios because app.js
 * does not contain failing routes. No real network port is opened: Supertest
 * binds an ephemeral port internally and closes it after each request.
 */

const express = require("express");
const request = require("supertest");

const app = require("../src/app");
const { AppError } = require("../src/errors/AppError");
const {
  notFoundHandler,
  errorHandler,
} = require("../src/middleware/errorHandler");

const INTERNAL_ERROR_MESSAGE =
  "connect ECONNREFUSED 127.0.0.1:3307 password=super-secret-password";

const createTestApp = () => {
  const testApp = express();

  testApp.get("/known-error", (req, res, next) => {
    next(new AppError("Event not found", 404));
  });

  testApp.get("/unexpected-error", () => {
    throw new Error(INTERNAL_ERROR_MESSAGE);
  });

  testApp.use(notFoundHandler);
  testApp.use(errorHandler);

  return testApp;
};

describe("AppError", () => {
  it("should carry an application message and HTTP status code", () => {
    const error = new AppError("Event not found", 404);

    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe("Event not found");
    expect(error.statusCode).toBe(404);
  });
});

describe("centralized error handling middleware", () => {
  const originalNodeEnv = process.env.NODE_ENV;

  afterEach(() => {
    process.env.NODE_ENV = originalNodeEnv;
  });

  it("should return a JSON 404 response for unknown routes", async () => {
    const response = await request(createTestApp()).get("/route-that-does-not-exist");

    expect(response.status).toBe(404);
    expect(response.headers["content-type"]).toMatch(/application\/json/);
    expect(response.body).toEqual({
      success: false,
      message: "Route not found",
    });
  });

  it("should return the status and message of a known application error", async () => {
    const response = await request(createTestApp()).get("/known-error");

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      success: false,
      message: "Event not found",
    });
  });

  it("should return HTTP 500 for unexpected server errors", async () => {
    const response = await request(createTestApp()).get("/unexpected-error");

    expect(response.status).toBe(500);
    expect(response.body.success).toBe(false);
    expect(response.body).not.toHaveProperty("stack");
  });

  it("should hide internal error details in production responses", async () => {
    process.env.NODE_ENV = "production";

    const response = await request(createTestApp()).get("/unexpected-error");

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      success: false,
      message: "Internal server error",
    });

    const serializedBody = JSON.stringify(response.body);
    expect(serializedBody).not.toContain("super-secret-password");
    expect(serializedBody).not.toContain("ECONNREFUSED");
    expect(serializedBody).not.toContain("stack");
  });

  it("should keep known application error messages in production", async () => {
    process.env.NODE_ENV = "production";

    const response = await request(createTestApp()).get("/known-error");

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      success: false,
      message: "Event not found",
    });
  });

  it("should preserve the existing health endpoint behaviour", async () => {
    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      message: "Event Ticket Booking API is running",
    });
  });
});
