import type { Event } from "./event";

export type BookingStatus = "CONFIRMED" | "CANCELLED";

export interface Booking {
  id: string;
  userId: string;
  eventId: string;
  ticketCount: number;
  totalPricePaise: number;
  bookedAt: string;
  status: BookingStatus;
  event: Pick<
    Event,
    | "id"
    | "eventCode"
    | "name"
    | "venue"
    | "category"
    | "startsAt"
    | "ticketPricePaise"
  >;
}

export interface CreateBookingInput {
  eventId: string;
  ticketCount: number;
}

export interface CreateBookingResponse {
  success: boolean;
  message: string;
  data: {
    booking: Booking;
  };
}

export interface BookingListResponse {
  success: boolean;
  data: {
    bookings: Booking[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
}

export interface BookingListFilters {
  page?: number;
  limit?: number;
}

export interface CancelBookingResponse {
  success: boolean;
  message: string;
  data: {
    booking: Booking;
  };
}