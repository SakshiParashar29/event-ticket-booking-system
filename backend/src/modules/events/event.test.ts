
import { randomUUID } from "node:crypto";

import argon2 from "argon2";
import request from "supertest";
import {
  afterAll,
  beforeAll,
  describe,
  expect,
  it
} from "vitest";

import app from "../../app.js";
import { prisma } from "../../config/prisma.js";

const testEmail = `event-admin-${randomUUID()}@example.com`;
const customerEmail = `event-customer-${randomUUID()}@example.com`;

const testPassword = "EventAdminPassword123!";

let adminId = "";
let adminToken = "";
let customerToken = "";

const createdEventIds: string[] = [];

function eventPayload(eventCode = `EVENT-${randomUUID()}`) {
  return {
    eventCode,
    name: "Test Music Festival",
    venue: "Kolkata Stadium",
    category: "Music",
    startsAt: new Date(
      Date.now() + 30 * 24 * 60 * 60 * 1000
    ).toISOString(),
    ticketPricePaise: 150000,
    totalSeats: 100
  };
}

async function createTestEvent(eventCode?: string) {
  const response = await request(app)
    .post("/api/v1/events")
    .set("Authorization", `Bearer ${adminToken}`)
    .send(eventPayload(eventCode));

  expect(response.status).toBe(201);

  const event = response.body.data.event;
  createdEventIds.push(event.id);

  return event;
}

beforeAll(async () => {
  // Create admin account.
  const passwordHash = await argon2.hash(testPassword);

  const admin = await prisma.user.create({
    data: {
      name: "Event Test Admin",
      email: testEmail,
      passwordHash,
      role: "ADMIN"
    }
  });

  adminId = admin.id;

  // Login as admin.
  const loginResponse = await request(app)
    .post("/api/v1/auth/login")
    .send({
      email: testEmail,
      password: testPassword
    });

  expect(loginResponse.status).toBe(200);

  adminToken = loginResponse.body.data.accessToken;
  expect(adminToken).toBeTruthy();

  // Create customer account.
  const customerPasswordHash = await argon2.hash(testPassword);

  await prisma.user.create({
    data: {
      name: "Event Test Customer",
      email: customerEmail,
      passwordHash: customerPasswordHash,
      role: "CUSTOMER"
    }
  });

  // Login as customer.
  const customerLogin = await request(app)
    .post("/api/v1/auth/login")
    .send({
      email: customerEmail,
      password: testPassword
    });

  expect(customerLogin.status).toBe(200);

  customerToken = customerLogin.body.data.accessToken;
  expect(customerToken).toBeTruthy();
});

afterAll(async () => {
  // Clean up bookings and events created during tests.
  if (createdEventIds.length > 0) {
    await prisma.booking.deleteMany({
      where: {
        eventId: {
          in: createdEventIds
        }
      }
    });

    await prisma.event.deleteMany({
      where: {
        id: {
          in: createdEventIds
        }
      }
    });
  }

  // Clean up test customer.
  await prisma.user.deleteMany({
    where: {
      email: customerEmail
    }
  });

  // Clean up test admin.
  await prisma.user.deleteMany({
    where: {
      email: testEmail
    }
  });
});

describe("Event management API", () => {
  it("should reject event creation without authentication", async () => {
    const response = await request(app)
      .post("/api/v1/events")
      .send(eventPayload());

    expect(response.status).toBe(401);
  });

  it("should reject event creation by a customer", async () => {
    const response = await request(app)
      .post("/api/v1/events")
      .set("Authorization", `Bearer ${customerToken}`)
      .send(eventPayload());

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("FORBIDDEN");
  });

  it("should allow an admin to create an event", async () => {
    const payload = eventPayload();

    const response = await request(app)
      .post("/api/v1/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(payload);

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);

    expect(response.body.data.event).toMatchObject({
      eventCode: payload.eventCode.toUpperCase(),
      name: payload.name,
      totalSeats: 100,
      availableSeats: 100
    });

    createdEventIds.push(response.body.data.event.id);
  });

  it("should reject duplicate event codes regardless of casing", async () => {
    const eventCode = `DUP-${randomUUID()}`;

    // First event: uppercase event code.
    const firstEvent = await createTestEvent(
      eventCode.toUpperCase()
    );

    expect(firstEvent.eventCode).toBe(eventCode.toUpperCase());

    // Second event: same event code in lowercase.
    const response = await request(app)
      .post("/api/v1/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(eventPayload(eventCode.toLowerCase()));

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe(
      "EVENT_CODE_ALREADY_EXISTS"
    );
  });

  it("should reject invalid event data", async () => {
    const response = await request(app)
      .post("/api/v1/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        ...eventPayload(),
        totalSeats: 0,
        ticketPricePaise: -100
      });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("should allow the public to list upcoming events", async () => {
    const event = await createTestEvent();

    const response = await request(app)
      .get("/api/v1/events");

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);

    expect(response.body.data.events).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: event.id
        })
      ])
    );

    expect(response.body.data.pagination).toMatchObject({
      page: 1,
      limit: 10
    });
  });

  it("should search events by name or venue", async () => {
    const event = await createTestEvent();

    const response = await request(app)
      .get("/api/v1/events")
      .query({ search: "Kolkata Stadium" });

    expect(response.status).toBe(200);

    expect(
      response.body.data.events.some(
        (item: { id: string }) => item.id === event.id
      )
    ).toBe(true);
  });

  it("should update event details without changing seat counts", async () => {
    const event = await createTestEvent();

    const response = await request(app)
      .patch(`/api/v1/events/${event.id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Updated Music Festival",
        ticketPricePaise: 200000
      });

    expect(response.status).toBe(200);

    expect(response.body.data.event).toMatchObject({
      name: "Updated Music Festival",
      ticketPricePaise: 200000,
      totalSeats: 100,
      availableSeats: 100
    });
  });

  it("should reject an update with an empty body", async () => {
    const event = await createTestEvent();

    const response = await request(app)
      .patch(`/api/v1/events/${event.id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({});

    expect(response.status).toBe(400);
  });

  it("should add seats without changing existing booked capacity", async () => {
    const event = await createTestEvent();

    const response = await request(app)
      .post(`/api/v1/events/${event.id}/seats`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        seatsToAdd: 25
      });

    expect(response.status).toBe(200);

    expect(response.body.data.event).toMatchObject({
      totalSeats: 125,
      availableSeats: 125
    });
  });

  it("should reject zero or negative additional seats", async () => {
    const event = await createTestEvent();

    const response = await request(app)
      .post(`/api/v1/events/${event.id}/seats`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        seatsToAdd: 0
      });

    expect(response.status).toBe(400);
  });

  it("should return 404 for an unknown event", async () => {
    const response = await request(app)
      .get(`/api/v1/events/${randomUUID()}`);

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("EVENT_NOT_FOUND");
  });

  it("should not delete an event with booking history", async () => {
    const event = await createTestEvent();

    await prisma.booking.create({
      data: {
        userId: adminId,
        eventId: event.id,
        ticketCount: 1,
        totalPricePaise: event.ticketPricePaise
      }
    });

    const response = await request(app)
      .delete(`/api/v1/events/${event.id}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("EVENT_HAS_BOOKINGS");
  });

  it("should delete an event that has no bookings", async () => {
    const event = await createTestEvent();

    const response = await request(app)
      .delete(`/api/v1/events/${event.id}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(200);

    const deletedEvent = await prisma.event.findUnique({
      where: { id: event.id }
    });

    expect(deletedEvent).toBeNull();

    const index = createdEventIds.indexOf(event.id);

    if (index !== -1) {
      createdEventIds.splice(index, 1);
    }
  });
});
