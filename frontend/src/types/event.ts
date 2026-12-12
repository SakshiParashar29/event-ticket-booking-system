export interface Event {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  ticketPricePaise: number;
  totalSeats: number;
  availableSeats: number;
  createdAt: string;
  updatedAt: string;
}

export interface EventFilters {
  search?: string;
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPricePaise?: number;
  maxPricePaise?: number;
  page?: number;
  limit?: number;
}

export interface EventListResponse {
  success: boolean;
  data: {
    events: Event[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
}

export interface SingleEventResponse {
  success: boolean;
  data: {
    event: Event;
  };
}

export type CreateEventInput = Pick<
  Event,
  | "eventCode"
  | "name"
  | "venue"
  | "category"
  | "startsAt"
  | "ticketPricePaise"
  | "totalSeats"
>;

export type UpdateEventInput = Partial<
  Pick<
    Event,
    | "eventCode"
    | "name"
    | "venue"
    | "category"
    | "startsAt"
    | "ticketPricePaise"
  >
>;

export interface AddSeatsInput {
  seatsToAdd: number;
}