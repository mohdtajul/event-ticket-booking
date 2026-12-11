const request = require("supertest");
const app = require("../src/app");

describe("GET /health", () => {
  test("should return API running message", async () => {
    const response = await request(app).get("/health");

    expect(response.statusCode).toBe(200);

    expect(response.body).toEqual({
      success: true,
      message: "Event Booking API is running",
    });
  });
});