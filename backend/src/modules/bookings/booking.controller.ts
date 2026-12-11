
import type { RequestHandler } from "express";

import { ApiError } from "../../middlewares/error-handler.js";

import {
  bookingIdSchema,
  createBookingSchema,
  listBookingsQuerySchema
} from "./booking.schema.js";

import {
  cancelBooking,
  createBooking,
  getMyBooking,
  getMyBookings
} from "./booking.service.js";

function getUserId(req: Parameters<RequestHandler>[0]): string {
  if (!req.authUser) {
    throw new ApiError(
      401,
      "UNAUTHENTICATED",
      "Authentication is required"
    );
  }

  return req.authUser.id;
}

export const createBookingController: RequestHandler = async (
  req,
  res
) => {
  const userId = getUserId(req);
  const input = createBookingSchema.parse(req.body);

  const booking = await createBooking(userId, input);

  res.status(201).json({
    success: true,
    message: "Tickets booked successfully",
    data: { booking }
  });
};

export const listMyBookingsController: RequestHandler = async (
  req,
  res
) => {
  const userId = getUserId(req);
  const query = listBookingsQuerySchema.parse(req.query);

  const result = await getMyBookings(userId, query);

  res.status(200).json({
    success: true,
    data: result
  });
};

export const getMyBookingController: RequestHandler = async (
  req,
  res
) => {
  const userId = getUserId(req);
  const { id } = bookingIdSchema.parse(req.params);

  const booking = await getMyBooking(userId, id);

  res.status(200).json({
    success: true,
    data: { booking }
  });
};

export const cancelBookingController: RequestHandler = async (
  req,
  res
) => {
  const userId = getUserId(req);
  const { id } = bookingIdSchema.parse(req.params);

  const booking = await cancelBooking(userId, id);

  res.status(200).json({
    success: true,
    message: "Booking cancelled successfully",
    data: { booking }
  });
};
