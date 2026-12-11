
import type { RequestHandler } from "express";

// import { ApiError } from "../../middlewares/error-handler.js";

import {
  addSeatsSchema,
  createEventSchema,
  eventIdSchema,
  listEventsQuerySchema,
  updateEventSchema
} from "./event.schema.js";

import {
  addEventSeats,
  createEvent,
  deleteEvent,
  getEventById,
  getEvents,
  updateEvent
} from "./event.service.js";

export const createEventController: RequestHandler = async (
  req,
  res
) => {
  const input = createEventSchema.parse(req.body);
  const event = await createEvent(input);

  res.status(201).json({
    success: true,
    message: "Event created successfully",
    data: { event }
  });
};

export const listEventsController: RequestHandler = async (
  req,
  res
) => {
  const filters = listEventsQuerySchema.parse(req.query);
  const result = await getEvents(filters);

  res.status(200).json({
    success: true,
    data: result
  });
};

export const getEventController: RequestHandler = async (
  req,
  res
) => {
  const { id } = eventIdSchema.parse(req.params);
  const event = await getEventById(id);

  res.status(200).json({
    success: true,
    data: { event }
  });
};

export const updateEventController: RequestHandler = async (
  req,
  res
) => {
  const { id } = eventIdSchema.parse(req.params);
  const input = updateEventSchema.parse(req.body);

  const event = await updateEvent(id, input);

  res.status(200).json({
    success: true,
    message: "Event updated successfully",
    data: { event }
  });
};

export const deleteEventController: RequestHandler = async (
  req,
  res
) => {
  const { id } = eventIdSchema.parse(req.params);

  await deleteEvent(id);

  res.status(200).json({
    success: true,
    message: "Event deleted successfully"
  });
};

export const addEventSeatsController: RequestHandler = async (
  req,
  res
) => {
  const { id } = eventIdSchema.parse(req.params);
  const { seatsToAdd } = addSeatsSchema.parse(req.body);

  const event = await addEventSeats(id, seatsToAdd);

  res.status(200).json({
    success: true,
    message: "Seats added successfully",
    data: { event }
  });
};
