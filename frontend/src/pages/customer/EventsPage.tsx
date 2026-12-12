
import { useEffect, useState } from "react";
import axios from "axios";
import { CalendarDays, MapPin, Search, Ticket, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/useAuth";

import type { Event, EventFilters } from "../../types/event";
import { fetchEvents } from "../../api/event";
import { createBooking } from "../../api/booking";


const PAGE_SIZE = 9;

const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

function formatPrice(priceInPaise: number) {
  return currencyFormatter.format(priceInPaise / 100);
}

function formatEventDate(date: string) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(date));
}

function getErrorMessage(error: unknown) {
  if (axios.isAxiosError(error)) {
    return (
      error.response?.data?.error?.message ??
      "Unable to load events. Please try again."
    );
  }

  return "Something went wrong while loading events.";
}

export default function EventsPage() {
  const { user, logout } = useAuth();
  const [events, setEvents] = useState<Event[]>([]);
  const [currentTime] = useState(() => Date.now());

  const [filters, setFilters] = useState<EventFilters>({
    page: 1,
    limit: PAGE_SIZE,
  });

  const [searchInput, setSearchInput] = useState("");
  const [categoryInput, setCategoryInput] = useState("");
  const [startDateInput, setStartDateInput] = useState("");
  const [endDateInput, setEndDateInput] = useState("");
  const [minPriceInput, setMinPriceInput] = useState("");
  const [maxPriceInput, setMaxPriceInput] = useState("");

  const [totalPages, setTotalPages] = useState(0);
  const [totalEvents, setTotalEvents] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [ticketCount, setTicketCount] = useState(1);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [bookingSuccess, setBookingSuccess] = useState("");
  const [refreshVersion, setRefreshVersion] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadEvents() {
      setLoading(true);
      setError("");

      try {
        const result = await fetchEvents(filters);

        if (!active) return;

        setEvents(result.events);
        setTotalPages(result.pagination.totalPages);
        setTotalEvents(result.pagination.total);
      } catch (err) {
        if (active) {
          setError(getErrorMessage(err));
          setEvents([]);
          setTotalPages(0);
          setTotalEvents(0);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadEvents();

    return () => {
      active = false;
    };
  }, [filters, refreshVersion]);

  function handleFilterSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextFilters: EventFilters = {
      page: 1,
      limit: PAGE_SIZE,
    };

    const search = searchInput.trim();
    const category = categoryInput.trim();

    if (search) nextFilters.search = search;
    if (category) nextFilters.category = category;

    if (startDateInput) {
      nextFilters.startDate = new Date(startDateInput).toISOString();
    }

    if (endDateInput) {
      // Include the entire selected end date.
      const endOfDay = new Date(`${endDateInput}T23:59:59.999`);
      nextFilters.endDate = endOfDay.toISOString();
    }

    if (minPriceInput !== "") {
      nextFilters.minPricePaise = Math.round(Number(minPriceInput) * 100);
    }

    if (maxPriceInput !== "") {
      nextFilters.maxPricePaise = Math.round(Number(maxPriceInput) * 100);
    }

    setFilters(nextFilters);
  }

  function clearFilters() {
    setSearchInput("");
    setCategoryInput("");
    setStartDateInput("");
    setEndDateInput("");
    setMinPriceInput("");
    setMaxPriceInput("");
    setFilters({ page: 1, limit: PAGE_SIZE });
  }

  function goToPage(page: number) {
    setFilters((current) => ({ ...current, page }));
  }

  function openBookingDialog(event: Event) {
    setSelectedEvent(event);
    setTicketCount(1);
    setBookingError("");
    setBookingSuccess("");
  }

  function closeBookingDialog() {
    if (bookingLoading) return;

    setSelectedEvent(null);
    setTicketCount(1);
    setBookingError("");
  }

  async function handleBooking() {
    if (!selectedEvent) return;

    if (
      !Number.isInteger(ticketCount) ||
      ticketCount < 1 ||
      ticketCount > selectedEvent.availableSeats
    ) {
      setBookingError(
        `Please select between 1 and ${selectedEvent.availableSeats} tickets.`
      );
      return;
    }

    setBookingLoading(true);
    setBookingError("");

    try {
      const booking = await createBooking({
        eventId: selectedEvent.id,
        ticketCount,
      });

      setSelectedEvent(null);
      setTicketCount(1);

      setBookingSuccess(
        `Booking confirmed! ${booking.ticketCount} ticket(s) booked for ${selectedEvent.name}.`
      );

      setRefreshVersion((current) => current + 1);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setBookingError(
          err.response?.data?.error?.message ??
          "Booking failed. Please try again."
        );

        if (err.response?.status === 409) {
          setRefreshVersion((current) => current + 1);
        }
      } else {
        setBookingError("Something went wrong. Please try again.");
      }
    } finally {
      setBookingLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-5 sm:px-6 lg:px-8">
          <Link to="/events" className="flex items-center gap-2">
            <div className="rounded-lg bg-indigo-600 p-2 text-white">
              <Ticket size={22} />
            </div>
            <span className="text-xl font-bold text-slate-900">
              Event<span className="text-indigo-600">Book</span>
            </span>
          </Link>

          <nav className="flex items-center gap-4 text-sm font-medium">
            <Link to="/events" className="text-indigo-600">
              Events
            </Link>

            <Link
              to="/my-bookings"
              className="text-slate-600 hover:text-indigo-600"
            >
              My Bookings
            </Link>

            <span className="hidden text-slate-500 sm:inline">
              {user?.name}
            </span>

            <button
              type="button"
              onClick={logout}
              className="rounded-lg border border-slate-300 px-3 py-2 text-slate-700 hover:bg-slate-50"
            >
              Log out
            </button>
          </nav>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <section className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-wider text-indigo-600">
            Discover experiences
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Find your next event
          </h1>
          <p className="mt-3 text-slate-600">
            Explore upcoming events and reserve your tickets.
          </p>
        </section>

        {/* Step 6: Booking success message */}
        {bookingSuccess && (
          <div
            role="status"
            className="mb-6 flex items-start justify-between gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-green-800"
          >
            <p className="text-sm font-medium">{bookingSuccess}</p>

            <button
              type="button"
              onClick={() => setBookingSuccess("")}
              aria-label="Dismiss booking confirmation"
            >
              <X size={18} />
            </button>
          </div>
        )}

        <form
          onSubmit={handleFilterSubmit}
          className="mb-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="sm:col-span-2 lg:col-span-3">
              <label
                htmlFor="event-search"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Search events
              </label>
              <div className="relative">
                <Search
                  size={19}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  id="event-search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Search by event name or venue..."
                  className="w-full rounded-lg border border-slate-300 py-3 pl-10 pr-4 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="category"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Category
              </label>
              <input
                id="category"
                value={categoryInput}
                onChange={(event) => setCategoryInput(event.target.value)}
                placeholder="e.g. Music"
                className="w-full rounded-lg border border-slate-300 px-3 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div>
              <label
                htmlFor="start-date"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                From date
              </label>
              <input
                id="start-date"
                type="date"
                value={startDateInput}
                onChange={(event) => setStartDateInput(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div>
              <label
                htmlFor="end-date"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                To date
              </label>
              <input
                id="end-date"
                type="date"
                min={startDateInput || undefined}
                value={endDateInput}
                onChange={(event) => setEndDateInput(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div>
              <label
                htmlFor="min-price"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Minimum price (₹)
              </label>
              <input
                id="min-price"
                type="number"
                min="0"
                step="0.01"
                value={minPriceInput}
                onChange={(event) => setMinPriceInput(event.target.value)}
                placeholder="0"
                className="w-full rounded-lg border border-slate-300 px-3 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div>
              <label
                htmlFor="max-price"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Maximum price (₹)
              </label>
              <input
                id="max-price"
                type="number"
                min="0"
                step="0.01"
                value={maxPriceInput}
                onChange={(event) => setMaxPriceInput(event.target.value)}
                placeholder="No maximum"
                className="w-full rounded-lg border border-slate-300 px-3 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-5 py-2.5 font-semibold text-white transition hover:bg-indigo-700"
            >
              Apply filters
            </button>
            <button
              type="button"
              onClick={clearFilters}
              className="rounded-lg border border-slate-300 px-5 py-2.5 font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Clear filters
            </button>
          </div>
        </form>

        <section>
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900">
              Upcoming events
            </h2>
            {!loading && (
              <span className="text-sm text-slate-500">
                {totalEvents} {totalEvents === 1 ? "event" : "events"} found
              </span>
            )}
          </div>

          {loading && (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-slate-600">
              Loading events...
            </div>
          )}

          {!loading && error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-700"
            >
              <p className="font-semibold">Could not load events</p>
              <p className="mt-1 text-sm">{error}</p>
              <button
                type="button"
                onClick={() => setFilters((current) => ({ ...current }))}
                className="mt-3 text-sm font-semibold underline"
              >
                Try again
              </button>
            </div>
          )}

          {!loading && !error && events.length === 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
              <Ticket className="mx-auto text-slate-400" size={36} />
              <h3 className="mt-4 text-lg font-semibold text-slate-900">
                No events found
              </h3>
              <p className="mt-2 text-sm text-slate-500">
                Try changing your search or filters.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 font-semibold text-indigo-600 hover:text-indigo-700"
              >
                Clear filters
              </button>
            </div>
          )}

          {!loading && !error && events.length > 0 && (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {events.map((event) => {
                const hasStarted =
                  new Date(event.startsAt).getTime() <= currentTime;
                const soldOut = event.availableSeats === 0;
                const cannotBook = hasStarted || soldOut;

                return (
                  <article
                    key={event.id}
                    className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                  >
                    <div className="flex min-h-32 items-start justify-between bg-linear-to-br from-indigo-600 to-violet-700 p-5 text-white">
                      <div>
                        <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">
                          {event.category}
                        </span>
                        <h3 className="mt-4 text-xl font-bold">
                          {event.name}
                        </h3>
                      </div>
                      <Ticket size={26} className="shrink-0 opacity-80" />
                    </div>

                    <div className="flex flex-1 flex-col p-5">
                      <div className="space-y-3 text-sm text-slate-600">
                        <p className="flex items-start gap-2">
                          <MapPin
                            size={17}
                            className="mt-0.5 shrink-0 text-indigo-600"
                          />
                          <span>{event.venue}</span>
                        </p>
                        <p className="flex items-start gap-2">
                          <CalendarDays
                            size={17}
                            className="mt-0.5 shrink-0 text-indigo-600"
                          />
                          <span>{formatEventDate(event.startsAt)}</span>
                        </p>
                      </div>

                      <div className="mt-5 flex items-end justify-between border-t border-slate-100 pt-4">
                        <div>
                          <p className="text-xs text-slate-500">
                            Ticket price
                          </p>
                          <p className="mt-1 text-xl font-bold text-slate-900">
                            {formatPrice(event.ticketPricePaise)}
                          </p>
                        </div>
                        <p className="text-right text-xs text-slate-500">
                          <span className="block font-semibold text-slate-700">
                            {event.availableSeats}
                          </span>
                          seats left
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={cannotBook}
                        onClick={() => openBookingDialog(event)}
                        className="mt-5 w-full rounded-lg bg-indigo-600 px-4 py-3 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
                      >
                        {soldOut
                          ? "Sold out"
                          : hasStarted
                            ? "Event started"
                            : "Book tickets"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {!loading && !error && totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-4">
              <button
                type="button"
                disabled={(filters.page ?? 1) <= 1}
                onClick={() => goToPage((filters.page ?? 1) - 1)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              <span className="text-sm text-slate-600">
                Page {filters.page ?? 1} of {totalPages}
              </span>

              <button
                type="button"
                disabled={(filters.page ?? 1) >= totalPages}
                onClick={() => goToPage((filters.page ?? 1) + 1)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Step 7: Booking dialog */}
      {selectedEvent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeBookingDialog();
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-dialog-title"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-indigo-600">
                  Reserve your seats
                </p>

                <h2
                  id="booking-dialog-title"
                  className="mt-1 text-2xl font-bold text-slate-900"
                >
                  Book tickets
                </h2>
              </div>

              <button
                type="button"
                disabled={bookingLoading}
                onClick={closeBookingDialog}
                aria-label="Close booking dialog"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-6 rounded-xl bg-slate-50 p-4">
              <h3 className="font-semibold text-slate-900">
                {selectedEvent.name}
              </h3>

              <p className="mt-1 text-sm text-slate-600">
                {selectedEvent.venue}
              </p>

              <p className="mt-2 text-sm text-slate-600">
                {formatEventDate(selectedEvent.startsAt)}
              </p>
            </div>

            <div className="mt-6">
              <label
                htmlFor="ticket-count"
                className="block text-sm font-semibold text-slate-700"
              >
                Number of tickets
              </label>

              <input
                id="ticket-count"
                type="number"
                min={1}
                max={selectedEvent.availableSeats}
                step={1}
                value={ticketCount}
                disabled={bookingLoading}
                onChange={(event) => {
                  const value = event.target.value;

                  setTicketCount(value === "" ? 0 : Number(value));
                  setBookingError("");
                }}
                className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-100"
              />

              <p className="mt-2 text-xs text-slate-500">
                {selectedEvent.availableSeats} seats currently available.
              </p>
            </div>

            <div className="mt-5 rounded-xl border border-indigo-100 bg-indigo-50 p-4">
              <div className="flex justify-between text-sm text-slate-600">
                <span>Price per ticket</span>
                <span>{formatPrice(selectedEvent.ticketPricePaise)}</span>
              </div>

              <div className="mt-2 flex justify-between text-sm text-slate-600">
                <span>Quantity</span>
                <span>{ticketCount}</span>
              </div>

              <div className="mt-3 flex justify-between border-t border-indigo-100 pt-3 font-bold text-slate-900">
                <span>Estimated total</span>
                <span>
                  {Number.isInteger(ticketCount) && ticketCount >= 1
                    ? formatPrice(
                      selectedEvent.ticketPricePaise * ticketCount
                    )
                    : "—"}
                </span>
              </div>

              <p className="mt-2 text-xs text-slate-500">
                Final booking amount is calculated by the server.
              </p>
            </div>

            {bookingError && (
              <p
                role="alert"
                className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700"
              >
                {bookingError}
              </p>
            )}

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                disabled={bookingLoading}
                onClick={closeBookingDialog}
                className="flex-1 rounded-lg border border-slate-300 px-4 py-3 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={
                  bookingLoading ||
                  !Number.isInteger(ticketCount) ||
                  ticketCount < 1 ||
                  ticketCount > selectedEvent.availableSeats
                }
                onClick={() => void handleBooking()}
                className="flex-1 rounded-lg bg-indigo-600 px-4 py-3 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {bookingLoading ? "Booking..." : "Confirm booking"}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
