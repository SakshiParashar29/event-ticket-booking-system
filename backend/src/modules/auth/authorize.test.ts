
import express from "express";

import { describe, expect, it } from "vitest";
import request from "supertest";
import { authorize } from "../../middlewares/authorize";
import { errorHandler } from "../../middlewares/error-handler";

function createTestApp(role: "ADMIN" | "CUSTOMER") {
  const app = express();

  app.get(
    "/protected",
    (req, _res, next) => {
      req.authUser = {
        id: "test-user-id",
        name: "Test User",
        email: "test@example.com",
        role,
        createdAt: new Date()
      };

      next();
    },
    authorize("ADMIN"),
    (_req, res) => {
      res.status(200).json({
        success: true,
        message: "Admin access granted"
      });
    }
  );

  app.use(errorHandler);

  return app;
}

describe("Role authorization middleware", () => {
  it("should allow an admin", async () => {
    const app = createTestApp("ADMIN");

    const response = await request(app).get("/protected");

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });

  it("should reject a customer", async () => {
    const app = createTestApp("CUSTOMER");

    const response = await request(app).get("/protected");

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("FORBIDDEN");
  });
});
