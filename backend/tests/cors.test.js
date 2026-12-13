/**
 * Tests for the CORS configuration in backend/src/app.js.
 *
 * Contract under test:
 *   - the local frontend origins (http://localhost:5173 and
 *     http://127.0.0.1:5173) receive Access-Control-Allow-Origin
 *   - an unapproved origin receives no allow-origin header (browsers
 *     block the response); there is no wildcard
 *   - OPTIONS preflight succeeds for allowed origins with the required
 *     methods and headers (Authorization, Content-Type)
 *   - requests without an Origin header (curl/Postman) keep working
 *   - API behavior underneath CORS (health body) is unchanged
 *
 * These tests need no database: they exercise app middleware only.
 */

const request = require("supertest");

const app = require("../src/app");

const LOCALHOST_ORIGIN = "http://localhost:5173";
const LOOPBACK_ORIGIN = "http://127.0.0.1:5173";
const UNAPPROVED_ORIGIN = "https://evil.example.com";

describe("CORS configuration", () => {
  it.each([LOCALHOST_ORIGIN, LOOPBACK_ORIGIN])(
    "allows actual requests from %s",
    async (origin) => {
      const response = await request(app)
        .get("/api/health")
        .set("Origin", origin);

      expect(response.status).toBe(200);
      expect(response.headers["access-control-allow-origin"]).toBe(origin);
      expect(response.body).toEqual({
        success: true,
        message: "Event Ticket Booking API is running",
      });
    },
  );

  it("does not allow an unapproved origin", async () => {
    const response = await request(app)
      .get("/api/health")
      .set("Origin", UNAPPROVED_ORIGIN);

    expect(
      response.headers["access-control-allow-origin"],
    ).toBeUndefined();
  });

  it("never reflects a wildcard origin", async () => {
    const response = await request(app)
      .get("/api/health")
      .set("Origin", LOCALHOST_ORIGIN);

    expect(response.headers["access-control-allow-origin"]).not.toBe("*");
  });

  it.each([LOCALHOST_ORIGIN, LOOPBACK_ORIGIN])(
    "answers OPTIONS preflight from %s with required methods and headers",
    async (origin) => {
      const response = await request(app)
        .options("/api/auth/login")
        .set("Origin", origin)
        .set("Access-Control-Request-Method", "POST")
        .set(
          "Access-Control-Request-Headers",
          "authorization,content-type",
        );

      expect(response.status).toBe(204);
      expect(response.headers["access-control-allow-origin"]).toBe(origin);

      const allowedMethods = response.headers[
        "access-control-allow-methods"
      ].toUpperCase();
      for (const method of ["GET", "POST", "PUT", "DELETE", "OPTIONS"]) {
        expect(allowedMethods).toContain(method);
      }

      const allowedHeaders = response.headers[
        "access-control-allow-headers"
      ].toLowerCase();
      expect(allowedHeaders).toContain("authorization");
      expect(allowedHeaders).toContain("content-type");
    },
  );

  it("does not approve preflight from an unapproved origin", async () => {
    const response = await request(app)
      .options("/api/auth/login")
      .set("Origin", UNAPPROVED_ORIGIN)
      .set("Access-Control-Request-Method", "POST")
      .set("Access-Control-Request-Headers", "authorization,content-type");

    expect(
      response.headers["access-control-allow-origin"],
    ).toBeUndefined();
  });

  it("keeps working for requests without an Origin header", async () => {
    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      message: "Event Ticket Booking API is running",
    });
    expect(
      response.headers["access-control-allow-origin"],
    ).toBeUndefined();
  });
});
