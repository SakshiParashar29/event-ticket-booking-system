
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import {
    CalendarDays,
    MapPin,
    Ticket,
    X,
} from "lucide-react";

import { cancelBooking, fetchBookings } from "../../api/booking";
import { useAuth } from "../../context/useAuth";
import type { Booking } from "../../types/booking";

const PAGE_SIZE = 10;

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

function getErrorMessage(error: unknown) {
    if (axios.isAxiosError(error)) {
        return (
            error.response?.data?.error?.message ??
            "Something went wrong. Please try again."
        );
    }

    return "Something went wrong. Please try again.";
}

export default function MyBookingsPage() {
    const { user, logout } = useAuth();
    const [currentTime] = useState(() => Date.now());
    const [bookings, setBookings] = useState<Booking[]>([]);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(0);
    const [totalBookings, setTotalBookings] = useState(0);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [cancellingId, setCancellingId] = useState<string | null>(null);
    const [cancelError, setCancelError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    const loadBookings = useCallback(async () => {
        try {
            const result = await fetchBookings({
                page,
                limit: PAGE_SIZE,
            });

            setBookings(result.bookings);
            setTotalPages(result.pagination.totalPages);
            setTotalBookings(result.pagination.total);
            setError("");
        } catch (err) {
            setError(getErrorMessage(err));
            setBookings([]);
            setTotalPages(0);
            setTotalBookings(0);
        } finally {
            setLoading(false);
        }
    }, [page]);

    useEffect(() => {
    let isActive = true;

    async function getBookings() {
        try {
            const result = await fetchBookings({
                page,
                limit: PAGE_SIZE,
            });

            if (!isActive) return;

            setBookings(result.bookings);
            setTotalPages(result.pagination.totalPages);
            setTotalBookings(result.pagination.total);
            setError("");
        } catch (err) {
            if (!isActive) return;

            setError(getErrorMessage(err));
            setBookings([]);
            setTotalPages(0);
            setTotalBookings(0);
        } finally {
            if (isActive) {
                setLoading(false);
            }
        }
    }

    void getBookings();

    return () => {
        isActive = false;
    };
}, [page]);

    async function handleCancel(booking: Booking) {
        const confirmed = window.confirm(
            `Are you sure you want to cancel your booking for "${booking.event.name}"?`
        );

        if (!confirmed) return;

        setCancellingId(booking.id);
        setCancelError("");
        setSuccessMessage("");

        try {
            await cancelBooking(booking.id);
            setSuccessMessage(
                `Your booking for "${booking.event.name}" has been cancelled.`
            );

            await loadBookings();
        } catch (err) {
            setCancelError(getErrorMessage(err));
            await loadBookings();
        } finally {
            setCancellingId(null);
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
                        <Link
                            to="/events"
                            className="text-slate-600 hover:text-indigo-600"
                        >
                            Events
                        </Link>
                        <Link
                            to="/my-bookings"
                            className="text-indigo-600"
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
                        Your activity
                    </p>
                    <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                        My Bookings
                    </h1>
                    <p className="mt-3 text-slate-600">
                        View and manage your event ticket bookings.
                    </p>
                </section>

                {successMessage && (
                    <div
                        role="status"
                        className="mb-6 flex items-start justify-between gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800"
                    >
                        <p>{successMessage}</p>
                        <button
                            type="button"
                            onClick={() => setSuccessMessage("")}
                            aria-label="Dismiss success message"
                        >
                            <X size={18} />
                        </button>
                    </div>
                )}

                {cancelError && (
                    <div
                        role="alert"
                        className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                    >
                        {cancelError}
                    </div>
                )}

                <section>
                    <div className="mb-5 flex items-center justify-between">
                        <h2 className="text-xl font-bold text-slate-900">
                            Booking history
                        </h2>
                        {!loading && (
                            <span className="text-sm text-slate-500">
                                {totalBookings}{" "}
                                {totalBookings === 1 ? "booking" : "bookings"}
                            </span>
                        )}
                    </div>

                    {loading && (
                        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-slate-600">
                            Loading your bookings...
                        </div>
                    )}

                    {!loading && error && (
                        <div
                            role="alert"
                            className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-700"
                        >
                            <p className="font-semibold">Could not load bookings</p>
                            <p className="mt-1 text-sm">{error}</p>
                            <button
                                type="button"
                                onClick={() => {
                                    setLoading(true);
                                    void loadBookings();
                                }}
                                className="mt-3 text-sm font-semibold underline"
                            >
                                Try again
                            </button>
                        </div>
                    )}

                    {!loading && !error && bookings.length === 0 && (
                        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
                            <Ticket className="mx-auto text-slate-400" size={40} />
                            <h3 className="mt-4 text-lg font-semibold text-slate-900">
                                No bookings yet
                            </h3>
                            <p className="mt-2 text-sm text-slate-500">
                                You haven't booked any events. Explore upcoming events to
                                reserve your tickets.
                            </p>
                            <Link
                                to="/events"
                                className="mt-5 inline-block rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700"
                            >
                                Explore events
                            </Link>
                        </div>
                    )}

                    {!loading && !error && bookings.length > 0 && (
                        <div className="space-y-5">
                            {bookings.map((booking) => {
                                const eventHasStarted =
                                    new Date(booking.event.startsAt).getTime() <= currentTime;

                                const canCancel =
                                    booking.status === "CONFIRMED" && !eventHasStarted;

                                return (
                                    <article
                                        key={booking.id}
                                        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
                                    >
                                        <div className="flex flex-wrap items-start justify-between gap-4">
                                            <div>
                                                <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                                                    {booking.event.category}
                                                </span>
                                                <h3 className="mt-3 text-xl font-bold text-slate-900">
                                                    {booking.event.name}
                                                </h3>
                                                <p className="mt-1 text-sm text-slate-500">
                                                    Booking ID: {booking.id}
                                                </p>
                                            </div>

                                            <span
                                                className={`rounded-full px-3 py-1 text-xs font-semibold ${booking.status === "CONFIRMED"
                                                    ? "bg-green-50 text-green-700"
                                                    : "bg-slate-100 text-slate-600"
                                                    }`}
                                            >
                                                {booking.status}
                                            </span>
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
                                                        {booking.event.venue}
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
                                                        {formatDate(booking.event.startsAt)}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex items-start gap-2">
                                                <Ticket
                                                    size={18}
                                                    className="mt-0.5 shrink-0 text-indigo-600"
                                                />
                                                <div>
                                                    <p className="text-xs text-slate-500">Tickets</p>
                                                    <p className="mt-1 text-sm font-medium text-slate-800">
                                                        {booking.ticketCount}
                                                    </p>
                                                </div>
                                            </div>

                                            <div>
                                                <p className="text-xs text-slate-500">
                                                    Total at booking
                                                </p>
                                                <p className="mt-1 text-sm font-bold text-slate-900">
                                                    {formatPrice(booking.totalPricePaise)}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                                            <p className="text-xs text-slate-500">
                                                Booked on {formatDate(booking.bookedAt)}
                                            </p>

                                            {canCancel && (
                                                <button
                                                    type="button"
                                                    disabled={cancellingId === booking.id}
                                                    onClick={() => void handleCancel(booking)}
                                                    className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                                                >
                                                    {cancellingId === booking.id
                                                        ? "Cancelling..."
                                                        : "Cancel booking"}
                                                </button>
                                            )}

                                            {booking.status === "CONFIRMED" && eventHasStarted && (
                                                <span className="text-xs text-slate-500">
                                                    Cancellation is no longer available.
                                                </span>
                                            )}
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
                                disabled={page <= 1}
                                onClick={() => setPage((current) => current - 1)}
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
                                onClick={() => setPage((current) => current + 1)}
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
