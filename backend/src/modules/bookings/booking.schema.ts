
import { z } from "zod";

export const createBookingSchema = z.object({
  eventId: z.string().uuid("Invalid event ID"),

  ticketCount: z
    .number()
    .int("Ticket count must be an integer")
    .min(1, "At least one ticket must be booked")
    .max(2_147_483_647, "Ticket count is too large")
});

export const bookingIdSchema = z.object({
  id: z.string().uuid("Invalid booking ID")
});

export const listBookingsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10)
});

export type CreateBookingInput = z.infer<
  typeof createBookingSchema
>;

export type ListBookingsQuery = z.infer<
  typeof listBookingsQuerySchema
>;
