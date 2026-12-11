
import { z } from "zod";

const futureDate = z.coerce.date().refine(
  (value) => value.getTime() > Date.now(),
  "Event date must be in the future"
);

const eventCodeSchema = z
  .string()
  .trim()
  .min(1, "Event code is required")
  .max(50, "Event code cannot exceed 50 characters")
  .transform((value) => value.toUpperCase());

export const createEventSchema = z.object({
  eventCode: eventCodeSchema,
  name: z.string().trim().min(2).max(150),
  venue: z.string().trim().min(2).max(200),
  category: z.string().trim().min(2).max(80),
  startsAt: futureDate,
  ticketPricePaise: z.number().int().min(0),
  totalSeats: z.number().int().min(1)
});

export const updateEventSchema = z
  .object({
    eventCode: eventCodeSchema.optional(),
    name: z.string().trim().min(2).max(150).optional(),
    venue: z.string().trim().min(2).max(200).optional(),
    category: z.string().trim().min(2).max(80).optional(),
    startsAt: futureDate.optional(),
    ticketPricePaise: z.number().int().min(0).optional()
  })
  .refine(
    (value) => Object.keys(value).length > 0,
    "At least one field must be provided"
  );

export const addSeatsSchema = z.object({
  seatsToAdd: z.number().int().min(1)
});

export const eventIdSchema = z.object({
  id: z.string().uuid("Invalid event ID")
});

export const listEventsQuerySchema = z
  .object({
    search: z.string().trim().min(1).optional(),
    name: z.string().trim().min(1).optional(),
    venue: z.string().trim().min(1).optional(),
    category: z.string().trim().min(1).optional(),
    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().optional(),
    minPricePaise: z.coerce.number().int().min(0).optional(),
    maxPricePaise: z.coerce.number().int().min(0).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10)
  })
  .refine(
    (value) =>
      !value.startDate ||
      !value.endDate ||
      value.startDate <= value.endDate,
    {
      message: "startDate cannot be later than endDate",
      path: ["endDate"]
    }
  )
  .refine(
    (value) =>
      value.minPricePaise === undefined ||
      value.maxPricePaise === undefined ||
      value.minPricePaise <= value.maxPricePaise,
    {
      message: "minPricePaise cannot exceed maxPricePaise",
      path: ["maxPricePaise"]
    }
  );

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type ListEventsQuery = z.infer<typeof listEventsQuerySchema>;
