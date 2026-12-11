
import { prisma } from "../../config/prisma.js";
import { ApiError } from "../../middlewares/error-handler.js";

import type {
  CreateBookingInput,
  ListBookingsQuery
} from "./booking.schema.js";

const MAX_POSTGRES_INTEGER = 2_147_483_647;

const bookingEventSelect = {
  id: true,
  eventCode: true,
  name: true,
  venue: true,
  category: true,
  startsAt: true,
  ticketPricePaise: true
} as const;

function calculateTotalPrice(
  ticketPricePaise: number,
  ticketCount: number
): number {
  const total = ticketPricePaise * ticketCount;

  if (
    !Number.isSafeInteger(total) ||
    total > MAX_POSTGRES_INTEGER
  ) {
    throw new ApiError(
      422,
      "BOOKING_TOTAL_TOO_LARGE",
      "The total booking price exceeds the supported limit"
    );
  }

  return total;
}

export async function createBooking(
  userId: string,
  input: CreateBookingInput
) {
  return prisma.$transaction(async (tx) => {
    const now = new Date();

    // 1. Find the event and obtain its current price.
    const event = await tx.event.findUnique({
      where: { id: input.eventId }
    });

    if (!event) {
      throw new ApiError(
        404,
        "EVENT_NOT_FOUND",
        "Event not found"
      );
    }

    // 2. Past events cannot be booked.
    if (event.startsAt <= now) {
      throw new ApiError(
        409,
        "EVENT_ALREADY_STARTED",
        "Tickets cannot be booked for an event that has already started"
      );
    }

    // 3. Calculate the price on the server.
    const totalPricePaise = calculateTotalPrice(
      event.ticketPricePaise,
      input.ticketCount
    );

    // 4. Atomically reserve seats.
    //
    // The database updates the event only if:
    // - The event still exists.
    // - It has not started.
    // - The price has not changed since we read it.
    // - Enough seats are still available.
    //
    // Competing requests cannot both reserve the same seats.
    const reservation = await tx.event.updateMany({
      where: {
        id: event.id,
        startsAt: {
          gt: now
        },
        ticketPricePaise: event.ticketPricePaise,
        availableSeats: {
          gte: input.ticketCount
        }
      },
      data: {
        availableSeats: {
          decrement: input.ticketCount
        }
      }
    });

    if (reservation.count !== 1) {
      // Find the reason the conditional reservation failed.
      const currentEvent = await tx.event.findUnique({
        where: { id: event.id }
      });

      if (!currentEvent) {
        throw new ApiError(
          404,
          "EVENT_NOT_FOUND",
          "Event not found"
        );
      }

      if (currentEvent.startsAt <= new Date()) {
        throw new ApiError(
          409,
          "EVENT_ALREADY_STARTED",
          "Tickets cannot be booked for an event that has already started"
        );
      }

      if (
        currentEvent.ticketPricePaise !==
        event.ticketPricePaise
      ) {
        throw new ApiError(
          409,
          "EVENT_PRICE_CHANGED",
          "The event price changed. Please retry your booking"
        );
      }

      if (currentEvent.availableSeats < input.ticketCount) {
        throw new ApiError(
          409,
          "INSUFFICIENT_SEATS",
          "Not enough seats are available"
        );
      }

      throw new ApiError(
        409,
        "BOOKING_CONFLICT",
        "The booking could not be completed. Please retry"
      );
    }

    // 5. Create the booking in the same transaction.
    //
    // If this insert fails, the seat decrement is rolled back.
    const booking = await tx.booking.create({
      data: {
        userId,
        eventId: event.id,
        ticketCount: input.ticketCount,
        totalPricePaise
      },
      include: {
        event: {
          select: bookingEventSelect
        }
      }
    });

    return booking;
  });
}

export async function getMyBookings(
  userId: string,
  query: ListBookingsQuery
) {
  const skip = (query.page - 1) * query.limit;

  const where = { userId };

  const [bookings, total] = await prisma.$transaction([
    prisma.booking.findMany({
      where,
      include: {
        event: {
          select: bookingEventSelect
        }
      },
      orderBy: {
        bookedAt: "desc"
      },
      skip,
      take: query.limit
    }),

    prisma.booking.count({ where })
  ]);

  return {
    bookings,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit)
    }
  };
}

export async function getMyBooking(
  userId: string,
  bookingId: string
) {
  // Filtering by both ID and user ID prevents another
  // customer from viewing someone else's booking.
  const booking = await prisma.booking.findFirst({
    where: {
      id: bookingId,
      userId
    },
    include: {
      event: {
        select: bookingEventSelect
      }
    }
  });

  if (!booking) {
    throw new ApiError(
      404,
      "BOOKING_NOT_FOUND",
      "Booking not found"
    );
  }

  return booking;
}

export async function cancelBooking(
  userId: string,
  bookingId: string
) {
  return prisma.$transaction(async (tx) => {
    // 1. Find the booking.
    const booking = await tx.booking.findUnique({
      where: {
        id: bookingId
      },
      include: {
        event: true
      }
    });

    if (!booking || booking.userId !== userId) {
      throw new ApiError(
        404,
        "BOOKING_NOT_FOUND",
        "Booking not found"
      );
    }

    // 2. Prevent cancelling twice.
    if (booking.status === "CANCELLED") {
      throw new ApiError(
        409,
        "BOOKING_ALREADY_CANCELLED",
        "This booking has already been cancelled"
      );
    }

    const now = new Date();

    // 3. Cancellation must happen before the event starts.
    if (booking.event.startsAt <= now) {
      throw new ApiError(
        409,
        "CANCELLATION_CLOSED",
        "Bookings cannot be cancelled after the event has started"
      );
    }

    // 4. Atomically change CONFIRMED to CANCELLED.
    //
    // Only one concurrent cancellation can change this row.
    const cancellation = await tx.booking.updateMany({
      where: {
        id: bookingId,
        userId,
        status: "CONFIRMED"
      },
      data: {
        status: "CANCELLED"
      }
    });

    if (cancellation.count !== 1) {
      const currentBooking = await tx.booking.findUnique({
        where: {
          id: bookingId
        }
      });

      if (currentBooking?.status === "CANCELLED") {
        throw new ApiError(
          409,
          "BOOKING_ALREADY_CANCELLED",
          "This booking has already been cancelled"
        );
      }

      throw new ApiError(
        404,
        "BOOKING_NOT_FOUND",
        "Booking not found"
      );
    }

    // 5. Restore seats only if the event has not started.
    //
    // If the event has started, this update fails and the
    // entire transaction rolls back, including cancellation.
    const seatRestoration = await tx.event.updateMany({
      where: {
        id: booking.eventId,
        startsAt: {
          gt: new Date()
        }
      },
      data: {
        availableSeats: {
          increment: booking.ticketCount
        }
      }
    });

    if (seatRestoration.count !== 1) {
      throw new ApiError(
        409,
        "CANCELLATION_CLOSED",
        "Bookings cannot be cancelled after the event has started"
      );
    }

    // 6. Return the updated booking.
    return tx.booking.findUniqueOrThrow({
      where: {
        id: bookingId
      },
      include: {
        event: {
          select: bookingEventSelect
        }
      }
    });
  });
}
