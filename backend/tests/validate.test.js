/**
 * Tests for the reusable Joi validation middleware.
 *
 * Contract under test:
 *   backend/src/middleware/validate.js
 *     - validate(schemas, options) returns an Express middleware
 *     - schemas: { body?, params?, query? } of Joi schemas
 *     - valid input: sanitized values are written back to req.body/req.params/req.query
 *       and next() is called with no arguments
 *     - invalid input: next(new AppError(message, 400)) is called and the route
 *       handler is never reached
 *
 * Test-only Express apps are used so each validation target and option can be
 * exercised in isolation. Supertest binds an ephemeral port; no real server
 * is started and no environment secrets are read.
 */

const express = require("express");
const request = require("supertest");
const Joi = require("joi");

const { AppError } = require("../src/errors/AppError");
const { validate } = require("../src/middleware/validate");
const {
  notFoundHandler,
  errorHandler,
} = require("../src/middleware/errorHandler");

const BODY_SCHEMA = Joi.object({
  name: Joi.string().min(1).required(),
  email: Joi.string().email().required(),
});

const PARAMS_SCHEMA = Joi.object({
  id: Joi.number().integer().positive().required(),
});

const QUERY_SCHEMA = Joi.object({
  page: Joi.number().integer().min(1).required(),
});

const createTestApp = (schemas, options) => {
  const onValid = jest.fn((req, res) => {
    res.status(200).json({
      success: true,
      body: req.body,
      params: req.params,
      query: req.query,
    });
  });

  const testApp = express();
  testApp.use(express.json());
  testApp.post("/items/:id", validate(schemas, options), onValid);
  testApp.use(notFoundHandler);
  testApp.use(errorHandler);

  return { app: testApp, onValid };
};

describe("validate middleware", () => {
  it("should pass a valid request body to the next middleware", async () => {
    const { app, onValid } = createTestApp({ body: BODY_SCHEMA }, { abortEarly: false });
    const payload = { name: "Ada", email: "ada@example.com" };

    const response = await request(app).post("/items/1").send(payload);

    expect(response.status).toBe(200);
    expect(onValid).toHaveBeenCalledTimes(1);
    expect(response.body.body).toEqual(payload);
  });

  it("should reject an invalid request body with the existing JSON error format", async () => {
    const { app, onValid } = createTestApp({ body: BODY_SCHEMA }, { abortEarly: false });

    const response = await request(app)
      .post("/items/1")
      .send({ name: "Ada", email: "not-an-email" });

    expect(response.status).toBe(400);
    expect(response.headers["content-type"]).toMatch(/application\/json/);
    expect(response.body).toEqual({
      success: false,
      message: expect.any(String),
    });
    expect(response.body).not.toHaveProperty("stack");
    expect(onValid).not.toHaveBeenCalled();
  });

  it("should report multiple validation errors when abortEarly is false", async () => {
    const { app } = createTestApp({ body: BODY_SCHEMA }, { abortEarly: false });

    const response = await request(app).post("/items/1").send({});

    expect(response.status).toBe(400);
    expect(response.body.message).toContain("name");
    expect(response.body.message).toContain("email");
  });

  it("should pass valid URL parameters to the next middleware", async () => {
    const { app, onValid } = createTestApp({ params: PARAMS_SCHEMA }, { abortEarly: false });

    const response = await request(app).post("/items/42").send({});

    expect(response.status).toBe(200);
    expect(onValid).toHaveBeenCalledTimes(1);
    expect(response.body.params).toEqual({ id: 42 });
  });

  it("should reject invalid URL parameters", async () => {
    const { app, onValid } = createTestApp({ params: PARAMS_SCHEMA }, { abortEarly: false });

    const response = await request(app).post("/items/not-a-number").send({});

    expect(response.status).toBe(400);
    expect(response.body.message).toContain("id");
    expect(onValid).not.toHaveBeenCalled();
  });

  it("should pass sanitized query parameters to the next middleware", async () => {
    const { app, onValid } = createTestApp(
      { query: QUERY_SCHEMA },
      { abortEarly: false, stripUnknown: true }
    );

    const response = await request(app).post("/items/1?page=2&debug=true").send({});

    expect(response.status).toBe(200);
    expect(onValid).toHaveBeenCalledTimes(1);
    expect(response.body.query).toEqual({ page: 2 });
  });

  it("should reject invalid query parameters", async () => {
    const { app, onValid } = createTestApp({ query: QUERY_SCHEMA }, { abortEarly: false });

    const response = await request(app).post("/items/1?page=0").send({});

    expect(response.status).toBe(400);
    expect(response.body.message).toContain("page");
    expect(onValid).not.toHaveBeenCalled();
  });

  it("should strip unknown body fields when stripUnknown is enabled", async () => {
    const { app } = createTestApp(
      { body: BODY_SCHEMA },
      { abortEarly: false, stripUnknown: true }
    );

    const response = await request(app)
      .post("/items/1")
      .send({ name: "Ada", email: "ada@example.com", role: "admin" });

    expect(response.status).toBe(200);
    expect(response.body.body).toEqual({ name: "Ada", email: "ada@example.com" });
  });

  it("should reject unknown body fields when the Joi schema forbids them", async () => {
    const strictSchema = Joi.object({
      name: Joi.string().required(),
    }).unknown(false);

    const { app, onValid } = createTestApp({ body: strictSchema }, { abortEarly: false });

    const response = await request(app)
      .post("/items/1")
      .send({ name: "Ada", role: "admin" });

    expect(response.status).toBe(400);
    expect(response.body.message).toContain("role");
    expect(onValid).not.toHaveBeenCalled();
  });

  it("should never call the next middleware when validation fails", async () => {
    const { app, onValid } = createTestApp({ body: BODY_SCHEMA }, { abortEarly: false });

    await request(app).post("/items/1").send({});

    expect(onValid).not.toHaveBeenCalled();
  });

  it("should forward a 400 AppError to the centralized error handler", () => {
    const next = jest.fn();
    const req = { body: {} };

    validate({ body: BODY_SCHEMA }, { abortEarly: false })(req, {}, next);

    expect(next).toHaveBeenCalledTimes(1);

    const error = next.mock.calls[0][0];
    expect(error).toBeInstanceOf(AppError);
    expect(error.statusCode).toBe(400);
  });
});
