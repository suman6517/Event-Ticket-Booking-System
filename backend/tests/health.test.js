const request = require("supertest");
const app = require("../src/app");

describe("GET /api/health", () => {
  it("should return API health status successfully", async () => {
    const response = await request(app).get("/api/health");

    expect(response.statusCode).toBe(200);
    expect(response.headers["content-type"]).toMatch(/application\/json/);

    expect(response.body).toEqual({
      success: true,
      message: "Event Ticket Booking API is running",
    });
  });
});
