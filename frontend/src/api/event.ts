import api from "./axios";

import type {
  AddSeatsInput,
  CreateEventInput,
  Event,
  EventFilters,
  EventListResponse,
  SingleEventResponse,
  UpdateEventInput
} from "../types/event";

export async function fetchEvents(filters: EventFilters = {}) {
  const response = await api.get<EventListResponse>("/events", {
    params: filters,
  });

  return response.data.data;
}

export async function fetchEventById(id: string): Promise<Event> {
  const response = await api.get<SingleEventResponse>(`/events/${id}`);

  return response.data.data.event;
}

export async function createEvent(input: CreateEventInput): Promise<Event> {
  const response = await api.post<{
    success: boolean;
    message: string;
    data: { event: Event };
  }>("/events", input);

  return response.data.data.event;
}

export async function updateEvent(
  id: string,
  input: UpdateEventInput,
): Promise<Event> {
  const response = await api.patch<{
    success: boolean;
    message: string;
    data: { event: Event };
  }>(`/events/${id}`, input);

  return response.data.data.event;
}

export async function deleteEvent(id: string): Promise<void> {
  await api.delete<{
    success: boolean;
    message: string;
  }>(`/events/${id}`);
}

export async function addEventSeats(
  id: string,
  input: AddSeatsInput,
): Promise<Event> {
  const response = await api.post<{
    success: boolean;
    message: string;
    data: { event: Event };
  }>(`/events/${id}/seats`, input);

  return response.data.data.event;
}