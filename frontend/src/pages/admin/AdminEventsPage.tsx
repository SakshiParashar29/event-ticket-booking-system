
import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import {
  CalendarDays,
  MapPin,
  Ticket,
} from "lucide-react";

import {
  fetchEvents,
  createEvent,
  updateEvent,
  deleteEvent,
  addEventSeats,
} from "../../api/event";

import { useAuth } from "../../context/useAuth";

import type {
  Event,
  CreateEventInput,
  UpdateEventInput,
} from "../../types/event";

const PAGE_SIZE = 10;

const initialForm = {
  eventCode: "",
  name: "",
  venue: "",
  category: "",
  startsAt: "",
  ticketPrice: "",
  totalSeats: "1",
};

const initialEditForm = {
  eventCode: "",
  name: "",
  venue: "",
  category: "",
  startsAt: "",
  ticketPrice: "",
};

function formatPrice(priceInPaise: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(priceInPaise / 100);
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(date));
}

function toLocalDateTimeInput(date: string) {
  const value = new Date(date);
  value.setMinutes(value.getMinutes() - value.getTimezoneOffset());

  return value.toISOString().slice(0, 16);
}

function getErrorMessage(error: unknown) {
  if (axios.isAxiosError(error)) {
    return (
      error.response?.data?.error?.message ??
      "Something went wrong. Please try again."
    );
  }

  return "Something went wrong. Please try again.";
}

export default function AdminEventsPage() {
  const { user, logout } = useAuth();

  const [events, setEvents] = useState<Event[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalEvents, setTotalEvents] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Create event form state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [formData, setFormData] = useState(initialForm);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");
  const [createSuccess, setCreateSuccess] = useState("");

  // Edit event form state
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [editFormData, setEditFormData] = useState(initialEditForm);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState("");
  const [editSuccess, setEditSuccess] = useState("");

  // Delete event state
  const [deletingEventId, setDeletingEventId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const [deleteSuccess, setDeleteSuccess] = useState("");

  // Add seats state
  const [showAddSeatsEventId, setShowAddSeatsEventId] = useState<string | null>(
    null,
  );
  const [seatsToAdd, setSeatsToAdd] = useState("");
  const [savingSeatsEventId, setSavingSeatsEventId] = useState<string | null>(
    null,
  );
  const [addSeatsError, setAddSeatsError] = useState("");
  const [addSeatsSuccess, setAddSeatsSuccess] = useState("");

  const [refreshVersion, setRefreshVersion] = useState(0);

  // Initialize minimum datetime using local time.
  const [minimumStartDateTime] = useState(() => {
    const date = new Date(Date.now() + 60_000);
    date.setMinutes(date.getMinutes() - date.getTimezoneOffset());

    return date.toISOString().slice(0, 16);
  });

  // Load events whenever page or refresh version changes.
  useEffect(() => {
    let isActive = true;

    async function loadEvents() {
      try {
        const result = await fetchEvents({
          page,
          limit: PAGE_SIZE,
        });

        if (!isActive) return;

        setEvents(result.events);
        setTotalPages(result.pagination.totalPages);
        setTotalEvents(result.pagination.total);
        setError("");
      } catch (err) {
        if (!isActive) return;

        setError(getErrorMessage(err));
        setEvents([]);
        setTotalPages(0);
        setTotalEvents(0);
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    }

    void loadEvents();

    return () => {
      isActive = false;
    };
  }, [page, refreshVersion]);

  // Create event submission handler.
  async function handleCreateEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setCreateError("");
    setCreateSuccess("");

    const ticketPrice = Number(formData.ticketPrice);
    const totalSeats = Number(formData.totalSeats);
    const startsAt = new Date(formData.startsAt);

    if (
      !Number.isFinite(ticketPrice) ||
      ticketPrice < 0 ||
      !/^\d+(\.\d{1,2})?$/.test(formData.ticketPrice)
    ) {
      setCreateError(
        "Enter a valid ticket price with up to 2 decimal places.",
      );
      return;
    }

    const ticketPricePaise = Math.round(ticketPrice * 100);

    if (!Number.isSafeInteger(ticketPricePaise)) {
      setCreateError("Ticket price is too large.");
      return;
    }

    if (!Number.isSafeInteger(totalSeats) || totalSeats < 1) {
      setCreateError("Total seats must be a positive integer.");
      return;
    }

    if (
      !formData.startsAt ||
      Number.isNaN(startsAt.getTime()) ||
      startsAt.getTime() <= Date.now()
    ) {
      setCreateError("Please select a future event date and time.");
      return;
    }

    const input: CreateEventInput = {
      eventCode: formData.eventCode.trim(),
      name: formData.name.trim(),
      venue: formData.venue.trim(),
      category: formData.category.trim(),
      startsAt: startsAt.toISOString(),
      ticketPricePaise,
      totalSeats,
    };

    setCreating(true);

    try {
      const createdEvent = await createEvent(input);

      setCreateSuccess(
        `"${createdEvent.name}" was created successfully.`,
      );

      setFormData(initialForm);
      setShowCreateForm(false);

      setLoading(true);
      setPage(1);
      setRefreshVersion((current) => current + 1);
    } catch (err) {
      setCreateError(getErrorMessage(err));
    } finally {
      setCreating(false);
    }
  }

  // Start editing an event.
  function handleStartEdit(event: Event) {
    setEditingEventId(event.id);

    setEditFormData({
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      startsAt: toLocalDateTimeInput(event.startsAt),
      ticketPrice: (event.ticketPricePaise / 100).toFixed(2),
    });

    setEditError("");
    setEditSuccess("");
    setShowCreateForm(false);
    setCreateError("");

    setShowAddSeatsEventId(null);
    setSeatsToAdd("");
    setAddSeatsError("");
  }

  // Cancel editing.
  function handleCancelEdit() {
    setEditingEventId(null);
    setEditFormData(initialEditForm);
    setEditError("");
  }

  // Submit updated event details.
  async function handleUpdateEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!editingEventId) return;

    setEditError("");
    setEditSuccess("");

    const ticketPrice = Number(editFormData.ticketPrice);
    const startsAt = new Date(editFormData.startsAt);

    if (
      !Number.isFinite(ticketPrice) ||
      ticketPrice < 0 ||
      !/^\d+(\.\d{1,2})?$/.test(editFormData.ticketPrice)
    ) {
      setEditError(
        "Enter a valid ticket price with up to 2 decimal places.",
      );
      return;
    }

    const ticketPricePaise = Math.round(ticketPrice * 100);

    if (!Number.isSafeInteger(ticketPricePaise)) {
      setEditError("Ticket price is too large.");
      return;
    }

    if (
      !editFormData.startsAt ||
      Number.isNaN(startsAt.getTime()) ||
      startsAt.getTime() <= Date.now()
    ) {
      setEditError("Please select a future event date and time.");
      return;
    }

    const input: UpdateEventInput = {
      eventCode: editFormData.eventCode.trim(),
      name: editFormData.name.trim(),
      venue: editFormData.venue.trim(),
      category: editFormData.category.trim(),
      startsAt: startsAt.toISOString(),
      ticketPricePaise,
    };

    setSavingEdit(true);

    try {
      const updatedEvent = await updateEvent(editingEventId, input);

      setEditSuccess(
        `"${updatedEvent.name}" was updated successfully.`,
      );

      setEditingEventId(null);
      setEditFormData(initialEditForm);

      setLoading(true);
      setRefreshVersion((current) => current + 1);
    } catch (err) {
      setEditError(getErrorMessage(err));
    } finally {
      setSavingEdit(false);
    }
  }

  // Delete event handler.
  async function handleDeleteEvent(event: Event) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${event.name}"? This action cannot be undone.`,
    );

    if (!confirmed) return;

    setDeleteError("");
    setDeleteSuccess("");
    setDeletingEventId(event.id);

    try {
      await deleteEvent(event.id);

      setDeleteSuccess(
        `"${event.name}" was deleted successfully.`,
      );

      setLoading(true);

      // Move to the previous page if the deleted event
      // was the only event on the current page.
      if (events.length === 1 && page > 1) {
        setPage((current) => current - 1);
      }

      setRefreshVersion((current) => current + 1);
    } catch (err) {
      if (
        axios.isAxiosError(err) &&
        err.response?.data?.error?.code === "EVENT_HAS_BOOKINGS"
      ) {
        setDeleteError(
          `"${event.name}" cannot be deleted because it has booking history.`,
        );
      } else {
        setDeleteError(getErrorMessage(err));
      }
    } finally {
      setDeletingEventId(null);
    }
  }

  // Toggle the Add Seats form for an event.
  function handleToggleAddSeats(eventId: string) {
    if (showAddSeatsEventId === eventId) {
      setShowAddSeatsEventId(null);
      setSeatsToAdd("");
      setAddSeatsError("");
      return;
    }

    setEditingEventId(null);
    setEditError("");

    setShowAddSeatsEventId(eventId);
    setSeatsToAdd("");
    setAddSeatsError("");
    setAddSeatsSuccess("");
  }

  // Submit additional seats for an event.
  async function handleAddSeats(event: FormEvent<HTMLFormElement>, eventId: string) {
    event.preventDefault();

    setAddSeatsError("");
    setAddSeatsSuccess("");

    const seats = Number(seatsToAdd);

    if (!Number.isSafeInteger(seats) || seats < 1) {
      setAddSeatsError("Enter a valid positive whole number of seats.");
      return;
    }

    setSavingSeatsEventId(eventId);

    try {
      await addEventSeats(eventId, {
        seatsToAdd: seats,
      });

      setAddSeatsSuccess(
        `Successfully added ${seats} ${seats === 1 ? "seat" : "seats"}.`,
      );

      setShowAddSeatsEventId(null);
      setSeatsToAdd("");

      // Reload from the backend so the displayed seat counts
      // always reflect the database values.
      setLoading(true);
      setRefreshVersion((current) => current + 1);
    } catch (err) {
      setAddSeatsError(getErrorMessage(err));
    } finally {
      setSavingSeatsEventId(null);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50">
      {/* Admin Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-5 sm:px-6 lg:px-8">
          <Link to="/admin" className="flex items-center gap-2">
            <div className="rounded-lg bg-indigo-600 p-2 text-white">
              <Ticket size={22} />
            </div>

            <span className="text-xl font-bold text-slate-900">
              Event<span className="text-indigo-600">Book</span>
              <span className="ml-2 text-sm font-medium text-slate-500">
                Admin
              </span>
            </span>
          </Link>

          <nav className="flex items-center gap-4 text-sm font-medium">
            <Link to="/admin" className="text-indigo-600">
              Manage Events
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
        {/* Page Heading */}
        <section className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-wider text-indigo-600">
            Administration
          </p>

          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            Manage Events
          </h1>

          <p className="mt-3 text-slate-600">
            View and manage your upcoming events.
          </p>
        </section>

        {/* Create Event Section */}
        <section className="mb-8">
          {createSuccess && (
            <div
              role="status"
              className="mb-4 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800"
            >
              {createSuccess}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Create a new event
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Add an event to your booking platform.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowCreateForm((current) => !current);
                setCreateError("");
                setCreateSuccess("");
              }}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              {showCreateForm ? "Close form" : "+ Create Event"}
            </button>
          </div>

          {showCreateForm && (
            <form
              onSubmit={(event) => void handleCreateEvent(event)}
              className="mt-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <h3 className="text-lg font-bold text-slate-900">
                Event Details
              </h3>

              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="eventCode"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Event Code
                  </label>

                  <input
                    id="eventCode"
                    name="eventCode"
                    value={formData.eventCode}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        eventCode: e.target.value,
                      })
                    }
                    required
                    maxLength={50}
                    placeholder="TECHCONF2027"
                    className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label
                    htmlFor="eventName"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Event Name
                  </label>

                  <input
                    id="eventName"
                    name="name"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        name: e.target.value,
                      })
                    }
                    required
                    minLength={2}
                    maxLength={150}
                    placeholder="Technology Conference 2027"
                    className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label
                    htmlFor="venue"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Venue
                  </label>

                  <input
                    id="venue"
                    name="venue"
                    value={formData.venue}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        venue: e.target.value,
                      })
                    }
                    required
                    minLength={2}
                    maxLength={200}
                    placeholder="Kolkata Convention Centre"
                    className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label
                    htmlFor="category"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Category
                  </label>

                  <input
                    id="category"
                    name="category"
                    value={formData.category}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        category: e.target.value,
                      })
                    }
                    required
                    minLength={2}
                    maxLength={80}
                    placeholder="Technology"
                    className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label
                    htmlFor="startsAt"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Event Date and Time
                  </label>

                  <input
                    id="startsAt"
                    type="datetime-local"
                    value={formData.startsAt}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        startsAt: e.target.value,
                      })
                    }
                    required
                    min={minimumStartDateTime}
                    className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label
                    htmlFor="ticketPrice"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Ticket Price (₹)
                  </label>

                  <input
                    id="ticketPrice"
                    type="number"
                    value={formData.ticketPrice}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        ticketPrice: e.target.value,
                      })
                    }
                    required
                    min="0"
                    step="0.01"
                    placeholder="1500.00"
                    className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label
                    htmlFor="totalSeats"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Total Seats
                  </label>

                  <input
                    id="totalSeats"
                    type="number"
                    value={formData.totalSeats}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        totalSeats: e.target.value,
                      })
                    }
                    required
                    min="1"
                    step="1"
                    placeholder="100"
                    className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {createError && (
                <p
                  role="alert"
                  className="mt-5 rounded-lg bg-red-50 p-3 text-sm text-red-700"
                >
                  {createError}
                </p>
              )}

              <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  disabled={creating}
                  onClick={() => {
                    setShowCreateForm(false);
                    setFormData(initialForm);
                    setCreateError("");
                  }}
                  className="rounded-lg border border-slate-300 px-5 py-3 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={creating}
                  className="rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {creating ? "Creating event..." : "Create Event"}
                </button>
              </div>
            </form>
          )}
        </section>

        {/* Edit Success Message */}
        {editSuccess && (
          <div
            role="status"
            className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800"
          >
            {editSuccess}
          </div>
        )}

        {/* Delete Success Message */}
        {deleteSuccess && (
          <div
            role="status"
            className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800"
          >
            {deleteSuccess}
          </div>
        )}

        {/* Delete Error Message */}
        {deleteError && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            {deleteError}
          </div>
        )}

        {/* Add Seats Success Message */}
        {addSeatsSuccess && (
          <div
            role="status"
            className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800"
          >
            {addSeatsSuccess}
          </div>
        )}

        {/* Existing Events List */}
        <section>
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900">
              Upcoming Events
            </h2>

            {!loading && !error && (
              <span className="text-sm text-slate-500">
                {totalEvents} {totalEvents === 1 ? "event" : "events"}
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
                onClick={() => {
                  setLoading(true);
                  setError("");
                  setRefreshVersion((current) => current + 1);
                }}
                className="mt-3 text-sm font-semibold underline"
              >
                Try again
              </button>
            </div>
          )}

          {!loading && !error && events.length === 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
              <Ticket className="mx-auto text-slate-400" size={40} />

              <h3 className="mt-4 text-lg font-semibold text-slate-900">
                No upcoming events
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                There are currently no upcoming events to manage.
              </p>
            </div>
          )}

          {!loading && !error && events.length > 0 && (
            <div className="space-y-5">
              {events.map((event) => (
                <article
                  key={event.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                        {event.category}
                      </span>

                      <h3 className="mt-3 text-xl font-bold text-slate-900">
                        {event.name}
                      </h3>

                      <p className="mt-1 text-sm text-slate-500">
                        Event code: {event.eventCode}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                        Upcoming
                      </span>

                      <button
                        type="button"
                        onClick={() => handleToggleAddSeats(event.id)}
                        disabled={savingSeatsEventId === event.id}
                        className="rounded-lg border border-green-200 px-3 py-2 text-sm font-semibold text-green-700 hover:bg-green-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {showAddSeatsEventId === event.id
                          ? "Close seats form"
                          : "Add Seats"}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleStartEdit(event)}
                        className="rounded-lg border border-indigo-200 px-3 py-2 text-sm font-semibold text-indigo-600 hover:bg-indigo-50"
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        disabled={deletingEventId === event.id}
                        onClick={() => void handleDeleteEvent(event)}
                        className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {deletingEventId === event.id
                          ? "Deleting..."
                          : "Delete"}
                      </button>
                    </div>
                  </div>

                  <div className="mt-5 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="flex items-start gap-2">
                      <MapPin
                        size={18}
                        className="mt-0.5 shrink-0 text-indigo-600"
                      />

                      <div>
                        <p className="text-xs text-slate-500">Venue</p>
                        <p className="mt-1 text-sm font-medium text-slate-800">
                          {event.venue}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2">
                      <CalendarDays
                        size={18}
                        className="mt-0.5 shrink-0 text-indigo-600"
                      />

                      <div>
                        <p className="text-xs text-slate-500">Event date</p>
                        <p className="mt-1 text-sm font-medium text-slate-800">
                          {formatDate(event.startsAt)}
                        </p>
                      </div>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">Ticket price</p>
                      <p className="mt-1 text-sm font-bold text-slate-900">
                        {formatPrice(event.ticketPricePaise)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">Available seats</p>
                      <p className="mt-1 text-sm font-bold text-slate-900">
                        {event.availableSeats} / {event.totalSeats}
                      </p>
                    </div>
                  </div>

                  {/* Add Seats Form */}
                  {showAddSeatsEventId === event.id && (
                    <form
                      onSubmit={(e) => void handleAddSeats(e, event.id)}
                      className="mt-6 rounded-xl border border-green-200 bg-green-50/40 p-5"
                    >
                      <h4 className="text-lg font-bold text-slate-900">
                        Add More Seats
                      </h4>

                      <p className="mt-1 text-sm text-slate-600">
                        Current capacity: {event.availableSeats} available out
                        of {event.totalSeats} total seats.
                      </p>

                      <div className="mt-5 max-w-sm">
                        <label
                          htmlFor={`seats-to-add-${event.id}`}
                          className="block text-sm font-medium text-slate-700"
                        >
                          Number of additional seats
                        </label>

                        <input
                          id={`seats-to-add-${event.id}`}
                          type="number"
                          value={seatsToAdd}
                          onChange={(e) => setSeatsToAdd(e.target.value)}
                          required
                          min="1"
                          step="1"
                          placeholder="Enter number of seats"
                          disabled={savingSeatsEventId === event.id}
                          className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-4 py-3 outline-none focus:border-green-500 disabled:opacity-50"
                        />
                      </div>

                      {addSeatsError && (
                        <p
                          role="alert"
                          className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700"
                        >
                          {addSeatsError}
                        </p>
                      )}

                      <div className="mt-5 flex flex-wrap justify-end gap-3">
                        <button
                          type="button"
                          disabled={savingSeatsEventId === event.id}
                          onClick={() => {
                            setShowAddSeatsEventId(null);
                            setSeatsToAdd("");
                            setAddSeatsError("");
                          }}
                          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                        >
                          Cancel
                        </button>

                        <button
                          type="submit"
                          disabled={savingSeatsEventId === event.id}
                          className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {savingSeatsEventId === event.id
                            ? "Adding seats..."
                            : "Confirm Add Seats"}
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Edit Event Form */}
                  {editingEventId === event.id && (
                    <form
                      onSubmit={(e) => void handleUpdateEvent(e)}
                      className="mt-6 rounded-xl border border-indigo-200 bg-indigo-50/40 p-5"
                    >
                      <h4 className="text-lg font-bold text-slate-900">
                        Edit Event
                      </h4>

                      <p className="mt-1 text-sm text-slate-500">
                        Update the event details below.
                      </p>

                      <div className="mt-5 grid gap-4 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="edit-event-code"
                            className="text-sm font-medium text-slate-700"
                          >
                            Event Code
                          </label>

                          <input
                            id="edit-event-code"
                            value={editFormData.eventCode}
                            onChange={(e) =>
                              setEditFormData({
                                ...editFormData,
                                eventCode: e.target.value,
                              })
                            }
                            required
                            maxLength={50}
                            className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="edit-event-name"
                            className="text-sm font-medium text-slate-700"
                          >
                            Event Name
                          </label>

                          <input
                            id="edit-event-name"
                            value={editFormData.name}
                            onChange={(e) =>
                              setEditFormData({
                                ...editFormData,
                                name: e.target.value,
                              })
                            }
                            required
                            minLength={2}
                            maxLength={150}
                            className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="edit-event-venue"
                            className="text-sm font-medium text-slate-700"
                          >
                            Venue
                          </label>

                          <input
                            id="edit-event-venue"
                            value={editFormData.venue}
                            onChange={(e) =>
                              setEditFormData({
                                ...editFormData,
                                venue: e.target.value,
                              })
                            }
                            required
                            minLength={2}
                            maxLength={200}
                            className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="edit-event-category"
                            className="text-sm font-medium text-slate-700"
                          >
                            Category
                          </label>

                          <input
                            id="edit-event-category"
                            value={editFormData.category}
                            onChange={(e) =>
                              setEditFormData({
                                ...editFormData,
                                category: e.target.value,
                              })
                            }
                            required
                            minLength={2}
                            maxLength={80}
                            className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="edit-event-date"
                            className="text-sm font-medium text-slate-700"
                          >
                            Event Date and Time
                          </label>

                          <input
                            id="edit-event-date"
                            type="datetime-local"
                            value={editFormData.startsAt}
                            onChange={(e) =>
                              setEditFormData({
                                ...editFormData,
                                startsAt: e.target.value,
                              })
                            }
                            required
                            min={minimumStartDateTime}
                            className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="edit-ticket-price"
                            className="text-sm font-medium text-slate-700"
                          >
                            Ticket Price (₹)
                          </label>

                          <input
                            id="edit-ticket-price"
                            type="number"
                            value={editFormData.ticketPrice}
                            onChange={(e) =>
                              setEditFormData({
                                ...editFormData,
                                ticketPrice: e.target.value,
                              })
                            }
                            required
                            min="0"
                            step="0.01"
                            className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                          />
                        </div>
                      </div>

                      {editError && (
                        <p
                          role="alert"
                          className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700"
                        >
                          {editError}
                        </p>
                      )}

                      <div className="mt-5 flex flex-wrap justify-end gap-3">
                        <button
                          type="button"
                          disabled={savingEdit}
                          onClick={handleCancelEdit}
                          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                        >
                          Cancel
                        </button>

                        <button
                          type="submit"
                          disabled={savingEdit}
                          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {savingEdit ? "Saving..." : "Save Changes"}
                        </button>
                      </div>
                    </form>
                  )}
                </article>
              ))}
            </div>
          )}

          {!loading && !error && totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-4">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => {
                  setLoading(true);
                  setPage((current) => current - 1);
                }}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              <span className="text-sm text-slate-600">
                Page {page} of {totalPages}
              </span>

              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => {
                  setLoading(true);
                  setPage((current) => current + 1);
                }}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
