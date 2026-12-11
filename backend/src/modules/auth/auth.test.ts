
import { randomUUID } from "node:crypto";

import { afterAll, describe, expect, it } from "vitest";
import request from "supertest";

import app from "../../app.js";
import { prisma } from "../../config/prisma.js";

const testEmail = `auth-test-${randomUUID()}@example.com`;
const testPassword = "TestPassword123!";
const testName = "Authentication Test User";

let accessToken: string | undefined;

describe("Authentication API", () => {
  afterAll(async () => {
    await prisma.user.deleteMany({
      where: {
        email: testEmail
      }
    });
  });

  it("should register a new customer", async () => {
    const response = await request(app)
      .post("/api/v1/auth/register")
      .send({
        name: testName,
        email: testEmail,
        password: testPassword,
        role: "ADMIN"
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);

    expect(response.body.data.user).toMatchObject({
      name: testName,
      email: testEmail,
      role: "CUSTOMER"
    });

    expect(response.body.data.user.passwordHash).toBeUndefined();

    expect(response.body.data.accessToken).toBeTypeOf("string");
    expect(response.body.data.tokenType).toBe("Bearer");
    expect(response.body.data.expiresIn).toBe(900);

    accessToken = response.body.data.accessToken;

    const storedUser = await prisma.user.findUnique({
      where: {
        email: testEmail
      }
    });

    expect(storedUser).not.toBeNull();
    expect(storedUser?.passwordHash).not.toBe(testPassword);
    expect(storedUser?.role).toBe("CUSTOMER");
  });

  it("should reject duplicate email registration", async () => {
    const response = await request(app)
      .post("/api/v1/auth/register")
      .send({
        name: testName,
        email: testEmail.toUpperCase(),
        password: testPassword
      });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe(
      "EMAIL_ALREADY_REGISTERED"
    );
  });

  it("should reject invalid registration input", async () => {
    const response = await request(app)
      .post("/api/v1/auth/register")
      .send({
        name: "A",
        email: "not-an-email",
        password: "123"
      });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("should reject login with an incorrect password", async () => {
    const response = await request(app)
      .post("/api/v1/auth/login")
      .send({
        email: testEmail,
        password: "WrongPassword123!"
      });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("INVALID_CREDENTIALS");
  });

  it("should reject login for an unknown email", async () => {
    const response = await request(app)
      .post("/api/v1/auth/login")
      .send({
        email: `unknown-${randomUUID()}@example.com`,
        password: testPassword
      });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("INVALID_CREDENTIALS");
  });

  it("should login with valid credentials", async () => {
    const response = await request(app)
      .post("/api/v1/auth/login")
      .send({
        email: testEmail.toUpperCase(),
        password: testPassword
      });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.user.email).toBe(testEmail);
    expect(response.body.data.user.role).toBe("CUSTOMER");
    expect(response.body.data.accessToken).toBeTypeOf("string");

    accessToken = response.body.data.accessToken;
  });

  it("should return the current authenticated user", async () => {
    expect(accessToken).toBeDefined();

    const response = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", `Bearer ${accessToken}`);

    expect(response.status).toBe(200);

    expect(response.body.data.user).toMatchObject({
      email: testEmail,
      role: "CUSTOMER"
    });

    expect(response.body.data.user.passwordHash).toBeUndefined();
  });

  it("should reject a request without a token", async () => {
    const response = await request(app)
      .get("/api/v1/auth/me");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("AUTH_TOKEN_MISSING");
  });

  it("should reject an invalid token", async () => {
    const response = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", "Bearer invalid.token.value");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe(
      "INVALID_OR_EXPIRED_TOKEN"
    );
  });

  it("should reject an incorrectly formatted authorization header", async () => {
    const response = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", "Token something");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("INVALID_AUTH_HEADER");
  });
});
