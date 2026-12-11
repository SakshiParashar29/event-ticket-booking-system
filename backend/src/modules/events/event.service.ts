
import { prisma } from "../../config/prisma.js";
import { ApiError } from "../../middlewares/error-handler.js";

import type {
  CreateEventInput,
  ListEventsQuery,
  UpdateEventInput
} from "./event.schema.js";

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2002"
  );
}

export async function createEvent(input: CreateEventInput) {
  try {
    return await prisma.event.create({
      data: {
        ...input,
        availableSeats: input.totalSeats
      }
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new ApiError(
        409,
        "EVENT_CODE_ALREADY_EXISTS",
        "An event with this event code already exists"
      );
    }

    throw error;
  }
}

export async function getEvents(filters: ListEventsQuery) {
  const {
    search,
    name,
    venue,
    category,
    startDate,
    endDate,
    minPricePaise,
    maxPricePaise,
    page,
    limit
  } = filters;

  const now = new Date();

  const where = {
    startsAt: {
      gt: now,
      ...(startDate ? { gte: startDate } : {}),
      ...(endDate ? { lte: endDate } : {})
    },

    ...(category
      ? {
          category: {
            equals: category,
            mode: "insensitive" as const
          }
        }
      : {}),

    ...(name
      ? {
          name: {
            contains: name,
            mode: "insensitive" as const
          }
        }
      : {}),

    ...(venue
      ? {
          venue: {
            contains: venue,
            mode: "insensitive" as const
          }
        }
      : {}),

    ...(search
      ? {
          OR: [
            {
              name: {
                contains: search,
                mode: "insensitive" as const
              }
            },
            {
              venue: {
                contains: search,
                mode: "insensitive" as const
              }
            }
          ]
        }
      : {}),

    ...(minPricePaise !== undefined || maxPricePaise !== undefined
      ? {
          ticketPricePaise: {
            ...(minPricePaise !== undefined
              ? { gte: minPricePaise }
              : {}),
            ...(maxPricePaise !== undefined
              ? { lte: maxPricePaise }
              : {})
          }
        }
      : {})
  };

  const skip = (page - 1) * limit;

  const [events, total] = await prisma.$transaction([
    prisma.event.findMany({
      where,
      orderBy: {
        startsAt: "asc"
      },
      skip,
      take: limit
    }),
    prisma.event.count({ where })
  ]);

  return {
    events,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  };
}

export async function getEventById(id: string) {
  const event = await prisma.event.findUnique({
    where: { id }
  });

  if (!event) {
    throw new ApiError(404, "EVENT_NOT_FOUND", "Event not found");
  }

  return event;
}

export async function updateEvent(
  id: string,
  input: UpdateEventInput
) {
  const existingEvent = await prisma.event.findUnique({
    where: { id }
  });

  if (!existingEvent) {
    throw new ApiError(404, "EVENT_NOT_FOUND", "Event not found");
  }

  try {
    return await prisma.event.update({
      where: { id },
      data: input
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new ApiError(
        409,
        "EVENT_CODE_ALREADY_EXISTS",
        "An event with this event code already exists"
      );
    }

    throw error;
  }
}

export async function deleteEvent(id: string) {
  const event = await prisma.event.findUnique({
    where: { id }
  });

  if (!event) {
    throw new ApiError(404, "EVENT_NOT_FOUND", "Event not found");
  }

  const bookingCount = await prisma.booking.count({
    where: { eventId: id }
  });

  if (bookingCount > 0) {
    throw new ApiError(
      409,
      "EVENT_HAS_BOOKINGS",
      "Events with booking history cannot be deleted"
    );
  }

  await prisma.event.delete({
    where: { id }
  });
}

export async function addEventSeats(
  id: string,
  seatsToAdd: number
) {
  try {
    return await prisma.event.update({
      where: { id },
      data: {
        totalSeats: {
          increment: seatsToAdd
        },
        availableSeats: {
          increment: seatsToAdd
        }
      }
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2025"
    ) {
      throw new ApiError(404, "EVENT_NOT_FOUND", "Event not found");
    }

    throw error;
  }
}
