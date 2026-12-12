import api from "./axios";

import type {
  Booking,
  CreateBookingInput,
  CreateBookingResponse,
  BookingListFilters,
  BookingListResponse,
  CancelBookingResponse
} from "../types/booking";

export async function createBooking(
  input: CreateBookingInput
): Promise<Booking> {
  const response = await api.post<CreateBookingResponse>(
    "/bookings",
    input
  );

  return response.data.data.booking;
}

export async function fetchBookings(filters: BookingListFilters = {}) {
  const response = await api.get<BookingListResponse>("/bookings", {
    params: filters,
  });

  return response.data.data;
}

export async function cancelBooking(id: string): Promise<Booking> {
  const response = await api.post<CancelBookingResponse>(
    `/bookings/${id}/cancel`
  );

  return response.data.data.booking;
}