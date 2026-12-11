
import { describe, it, expect } from "vitest";
import request from "supertest";

import app from "../../app.js";

describe("Health endpoints", () => {
  it("should return 200 when the API is running", async () => {
    const response = await request(app).get("/health");

    expect(response.status).toBe(200);

    expect(response.body).toMatchObject({
      success: true,
      status: "ok",
      service: "event-ticket-booking-api"
    });

    expect(response.body.timestamp).toBeTypeOf("string");
  });

  it("should return 404 for an unknown route", async () => {
    const response = await request(app).get("/unknown-route");

    expect(response.status).toBe(404);

    expect(response.body).toMatchObject({
      success: false,
      error: {
        code: "ROUTE_NOT_FOUND"
      }
    });
  });
});
