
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

const testPassword = "BookingTestPassword123!";

const customerEmail =
  `booking-customer-${randomUUID()}@example.com`;

const otherCustomerEmail =
  `booking-other-${randomUUID()}@example.com`;

let customerId = "";
let otherCustomerId = "";

let customerToken = "";
let otherCustomerToken = "";

const createdEventIds: string[] = [];

async function createTestEvent(options?: {
  totalSeats?: number;
  ticketPricePaise?: number;
  startsAt?: Date;
}) {
  const totalSeats = options?.totalSeats ?? 10;

  const event = await prisma.event.create({
    data: {
      eventCode: `BOOK-${randomUUID()}`,
      name: "Booking Test Event",
      venue: "Kolkata",
      category: "Testing",
      startsAt:
        options?.startsAt ??
        new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      ticketPricePaise: options?.ticketPricePaise ?? 10000,
      totalSeats,
      availableSeats: totalSeats
    }
  });

  createdEventIds.push(event.id);

  return event;
}

async function bookEvent(
  token: string,
  eventId: string,
  ticketCount: number
) {
  return request(app)
    .post("/api/v1/bookings")
    .set("Authorization", `Bearer ${token}`)
    .send({
      eventId,
      ticketCount
    });
}

beforeAll(async () => {
  const passwordHash = await argon2.hash(testPassword);

  // Create first customer.
  const customer = await prisma.user.create({
    data: {
      name: "Booking Test Customer",
      email: customerEmail,
      passwordHash,
      role: "CUSTOMER"
    }
  });

  customerId = customer.id;

  // Create second customer.
  const otherCustomer = await prisma.user.create({
    data: {
      name: "Other Booking Customer",
      email: otherCustomerEmail,
      passwordHash,
      role: "CUSTOMER"
    }
  });

  otherCustomerId = otherCustomer.id;

  // Login as first customer.
  const customerLogin = await request(app)
    .post("/api/v1/auth/login")
    .send({
      email: customerEmail,
      password: testPassword
    });

  expect(customerLogin.status).toBe(200);

  customerToken = customerLogin.body.data.accessToken;
  expect(customerToken).toBeTruthy();

  // Login as second customer.
  const otherCustomerLogin = await request(app)
    .post("/api/v1/auth/login")
    .send({
      email: otherCustomerEmail,
      password: testPassword
    });

  expect(otherCustomerLogin.status).toBe(200);

  otherCustomerToken = otherCustomerLogin.body.data.accessToken;
  expect(otherCustomerToken).toBeTruthy();
});

afterAll(async () => {
  // Delete bookings before events and users because of
  // the foreign-key restrictions in the Prisma schema.
  await prisma.booking.deleteMany({
    where: {
      OR: [
        {
          userId: {
            in: [customerId, otherCustomerId]
          }
        },
        {
          eventId: {
            in: createdEventIds
          }
        }
      ]
    }
  });

  // Delete test events.
  if (createdEventIds.length > 0) {
    await prisma.event.deleteMany({
      where: {
        id: {
          in: createdEventIds
        }
      }
    });
  }

  // Delete test users.
  await prisma.user.deleteMany({
    where: {
      id: {
        in: [customerId, otherCustomerId]
      }
    }
  });
});

describe("Booking API", () => {
  it("should reject booking without authentication", async () => {
    const event = await createTestEvent();

    const response = await request(app)
      .post("/api/v1/bookings")
      .send({
        eventId: event.id,
        ticketCount: 1
      });

    expect(response.status).toBe(401);
  });

  it("should successfully book tickets and preserve the booking price", async () => {
    const event = await createTestEvent({
      totalSeats: 10,
      ticketPricePaise: 15000
    });

    const response = await bookEvent(
      customerToken,
      event.id,
      2
    );

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);

    expect(response.body.data.booking).toMatchObject({
      userId: customerId,
      eventId: event.id,
      ticketCount: 2,
      totalPricePaise: 30000,
      status: "CONFIRMED"
    });

    const updatedEvent = await prisma.event.findUniqueOrThrow({
      where: { id: event.id }
    });

    expect(updatedEvent.availableSeats).toBe(8);

    // Change the event price after the booking.
    await prisma.event.update({
      where: { id: event.id },
      data: {
        ticketPricePaise: 25000
      }
    });

    // The existing booking should retain its original price.
    const savedBooking = await prisma.booking.findUniqueOrThrow({
      where: {
        id: response.body.data.booking.id
      }
    });

    expect(savedBooking.totalPricePaise).toBe(30000);
  });

  it("should reject invalid ticket counts", async () => {
    const event = await createTestEvent();

    const invalidCounts = [0, -1, 1.5, "2"];

    for (const ticketCount of invalidCounts) {
      const response = await request(app)
        .post("/api/v1/bookings")
        .set("Authorization", `Bearer ${customerToken}`)
        .send({
          eventId: event.id,
          ticketCount
        });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe(
        "VALIDATION_ERROR"
      );
    }

    const unchangedEvent = await prisma.event.findUniqueOrThrow({
      where: { id: event.id }
    });

    expect(unchangedEvent.availableSeats).toBe(10);
  });

  it("should reject booking for an unknown event", async () => {
    const response = await bookEvent(
      customerToken,
      randomUUID(),
      1
    );

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("EVENT_NOT_FOUND");
  });

  it("should reject booking for an event that has already started", async () => {
    const event = await createTestEvent({
      startsAt: new Date(Date.now() - 60_000)
    });

    const response = await bookEvent(
      customerToken,
      event.id,
      1
    );

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe(
      "EVENT_ALREADY_STARTED"
    );

    const unchangedEvent = await prisma.event.findUniqueOrThrow({
      where: { id: event.id }
    });

    expect(unchangedEvent.availableSeats).toBe(10);
  });

  it("should reject booking when seats are insufficient", async () => {
    const event = await createTestEvent({
      totalSeats: 2
    });

    const response = await bookEvent(
      customerToken,
      event.id,
      3
    );

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe(
      "INSUFFICIENT_SEATS"
    );

    const unchangedEvent = await prisma.event.findUniqueOrThrow({
      where: { id: event.id }
    });

    expect(unchangedEvent.availableSeats).toBe(2);

    const bookingCount = await prisma.booking.count({
      where: {
        eventId: event.id
      }
    });

    expect(bookingCount).toBe(0);
  });

  it("should list only the authenticated customer's bookings", async () => {
    const event = await createTestEvent();

    await bookEvent(customerToken, event.id, 1);

    const response = await request(app)
      .get("/api/v1/bookings")
      .set("Authorization", `Bearer ${customerToken}`);

    expect(response.status).toBe(200);

    expect(
      response.body.data.bookings.length
    ).toBeGreaterThanOrEqual(1);

    expect(
      response.body.data.bookings.every(
        (booking: { userId: string }) =>
          booking.userId === customerId
      )
    ).toBe(true);
  });

  it("should allow the owner to view a booking", async () => {
    const event = await createTestEvent();

    const bookingResponse = await bookEvent(
      customerToken,
      event.id,
      1
    );

    const bookingId =
      bookingResponse.body.data.booking.id;

    const response = await request(app)
      .get(`/api/v1/bookings/${bookingId}`)
      .set("Authorization", `Bearer ${customerToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data.booking.id).toBe(bookingId);
  });

  it("should prevent another customer from viewing a booking", async () => {
    const event = await createTestEvent();

    const bookingResponse = await bookEvent(
      customerToken,
      event.id,
      1
    );

    const bookingId =
      bookingResponse.body.data.booking.id;

    const response = await request(app)
      .get(`/api/v1/bookings/${bookingId}`)
      .set("Authorization", `Bearer ${otherCustomerToken}`);

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe(
      "BOOKING_NOT_FOUND"
    );
  });

  it("should cancel a booking and restore seats", async () => {
    const event = await createTestEvent({
      totalSeats: 10
    });

    const bookingResponse = await bookEvent(
      customerToken,
      event.id,
      3
    );

    const bookingId =
      bookingResponse.body.data.booking.id;

    const beforeCancellation = await prisma.event.findUniqueOrThrow({
      where: { id: event.id }
    });

    expect(beforeCancellation.availableSeats).toBe(7);

    const response = await request(app)
      .post(`/api/v1/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${customerToken}`);

    expect(response.status).toBe(200);

    expect(response.body.data.booking.status).toBe(
      "CANCELLED"
    );

    const afterCancellation = await prisma.event.findUniqueOrThrow({
      where: { id: event.id }
    });

    expect(afterCancellation.availableSeats).toBe(10);
  });

  it("should reject cancellation by another customer", async () => {
    const event = await createTestEvent();

    const bookingResponse = await bookEvent(
      customerToken,
      event.id,
      2
    );

    const bookingId =
      bookingResponse.body.data.booking.id;

    const response = await request(app)
      .post(`/api/v1/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${otherCustomerToken}`);

    expect(response.status).toBe(404);

    const booking = await prisma.booking.findUniqueOrThrow({
      where: { id: bookingId }
    });

    expect(booking.status).toBe("CONFIRMED");

    const updatedEvent = await prisma.event.findUniqueOrThrow({
      where: { id: event.id }
    });

    expect(updatedEvent.availableSeats).toBe(8);
  });

  it("should reject cancelling an already cancelled booking", async () => {
    const event = await createTestEvent();

    const bookingResponse = await bookEvent(
      customerToken,
      event.id,
      1
    );

    const bookingId =
      bookingResponse.body.data.booking.id;

    const firstCancellation = await request(app)
      .post(`/api/v1/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${customerToken}`);

    expect(firstCancellation.status).toBe(200);

    const secondCancellation = await request(app)
      .post(`/api/v1/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${customerToken}`);

    expect(secondCancellation.status).toBe(409);
    expect(secondCancellation.body.error.code).toBe(
      "BOOKING_ALREADY_CANCELLED"
    );

    const updatedEvent = await prisma.event.findUniqueOrThrow({
      where: { id: event.id }
    });

    // Seats must not be restored twice.
    expect(updatedEvent.availableSeats).toBe(10);
  });

  it("should not allow cancellation after an event starts", async () => {
    const event = await createTestEvent();

    const bookingResponse = await bookEvent(
      customerToken,
      event.id,
      2
    );

    const bookingId =
      bookingResponse.body.data.booking.id;

    // Simulate the event reaching its start time.
    await prisma.event.update({
      where: { id: event.id },
      data: {
        startsAt: new Date(Date.now() - 60_000)
      }
    });

    const response = await request(app)
      .post(`/api/v1/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${customerToken}`);

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe(
      "CANCELLATION_CLOSED"
    );

    const booking = await prisma.booking.findUniqueOrThrow({
      where: { id: bookingId }
    });

    expect(booking.status).toBe("CONFIRMED");

    const updatedEvent = await prisma.event.findUniqueOrThrow({
      where: { id: event.id }
    });

    expect(updatedEvent.availableSeats).toBe(8);
  });

  it("should prevent overselling during concurrent bookings", async () => {
    const event = await createTestEvent({
      totalSeats: 2
    });

    const results = await Promise.all([
      bookEvent(customerToken, event.id, 2),
      bookEvent(otherCustomerToken, event.id, 2)
    ]);

    const successfulBookings = results.filter(
      (response) => response.status === 201
    );

    const rejectedBookings = results.filter(
      (response) => response.status === 409
    );

    expect(successfulBookings).toHaveLength(1);
    expect(rejectedBookings).toHaveLength(1);

    expect(rejectedBookings[0].body.error.code).toBe(
      "INSUFFICIENT_SEATS"
    );

    const updatedEvent = await prisma.event.findUniqueOrThrow({
      where: { id: event.id }
    });

    expect(updatedEvent.availableSeats).toBe(0);

    const bookingCount = await prisma.booking.count({
      where: {
        eventId: event.id
      }
    });

    expect(bookingCount).toBe(1);
  });
});
