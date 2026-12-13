import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { cancelBooking, fetchMyBookings } from "../api/bookings";
import { ConfirmDialog } from "../components/common/ConfirmDialog";
import {
  EmptyState,
  ErrorBanner,
  LoadingState,
  SuccessBanner,
} from "../components/common/StateFeedback";
import { useAuth } from "../context/AuthContext";
import {
  formatINR,
  getEventDateParts,
  hasEventStarted,
} from "../utils/formatters";

export function MyBookingsPage() {
  const { token } = useAuth();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [targetBooking, setTargetBooking] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const loadBookings = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const data = await fetchMyBookings(token);
      setBookings(data);
    } catch (err) {
      setError(err.message || "Could not load your bookings.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleConfirmCancel = async () => {
    if (!targetBooking) return;
    setCancelling(true);
    setError("");
    setSuccess("");
    try {
      const updated = await cancelBooking(token, targetBooking.id);
      setBookings((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      setSuccess(
        `Cancelled ${updated.tickets} ticket(s) for ${updated.event_name}. Seats have been restored.`
      );
      setTargetBooking(null);
    } catch (err) {
      setError(err.message || "Could not cancel booking.");
      setTargetBooking(null);
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-500 dark:text-mint">
            Ticket Wallet
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-slate-950 dark:text-white sm:text-4xl">
            My Bookings
          </h1>
        </div>
        <Link
          to="/events"
          className="rounded-full border border-slate-300 px-5 py-2 text-xs font-semibold uppercase tracking-wider text-slate-800 hover:bg-slate-100 dark:border-white/20 dark:text-white dark:hover:bg-white/10"
        >
          Browse Events
        </Link>
      </div>

      <div className="mt-6 space-y-3">
        <ErrorBanner message={error} onRetry={loadBookings} />
        <SuccessBanner message={success} onDismiss={() => setSuccess("")} />
      </div>

      <div className="mt-6">
        {loading ? (
          <LoadingState label="Loading your tickets..." />
        ) : bookings.length === 0 ? (
          <EmptyState
            title="No bookings yet"
            description="When you book tickets for an upcoming event, your confirmed passes will appear here."
            action={
              <Link
                to="/events"
                className="inline-block rounded-full bg-gradient-to-r from-rose-500 to-indigo-600 px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-white"
              >
                Explore Events
              </Link>
            }
          />
        ) : (
          <ul className="space-y-4">
            {bookings.map((booking) => {
              const eventDate = getEventDateParts(booking.event_start_time);
              const bookedDate = getEventDateParts(booking.booked_at);
              const canCancel =
                booking.status === "confirmed" &&
                !hasEventStarted(booking.event_start_time);
              const canBookAgain = !hasEventStarted(booking.event_start_time);

              return (
                <li
                  key={booking.id}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-white/10 dark:bg-card"
                >
                  <div className="flex flex-col justify-between gap-5 p-6 sm:flex-row sm:items-center">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span
                          className={`rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wider ${
                            booking.status === "confirmed"
                              ? "bg-emerald-500/15 text-emerald-700 ring-1 ring-emerald-500/30 dark:text-mint"
                              : "bg-slate-200 text-slate-600 dark:bg-white/10 dark:text-slate-400"
                          }`}
                        >
                          {booking.status}
                        </span>
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          #{booking.event_code}
                        </span>
                      </div>

                      <h2 className="mt-2.5 font-display text-2xl font-bold text-slate-950 dark:text-white">
                        <Link
                          to={`/events/${booking.event_id}`}
                          className="transition-colors hover:text-rose-500 dark:hover:text-mint"
                        >
                          {booking.event_name}
                        </Link>
                      </h2>
                      <dl className="mt-4 grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-cinema/60 sm:grid-cols-2">
                        <div>
                          <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Venue
                          </dt>
                          <dd className="mt-1 text-sm font-medium text-slate-800 dark:text-slate-200">
                            {booking.venue}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Event date &amp; time
                          </dt>
                          <dd className="mt-1 text-sm font-medium text-slate-800 dark:text-slate-200">
                            {eventDate.fullDate}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Booked on
                          </dt>
                          <dd className="mt-1 text-sm font-medium text-slate-800 dark:text-slate-200">
                            {bookedDate.fullDate}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Tickets &amp; price each
                          </dt>
                          <dd className="mt-1 text-sm font-medium text-slate-800 dark:text-slate-200">
                            {booking.tickets} × {formatINR(booking.ticket_price)}
                          </dd>
                        </div>
                        {booking.attendees?.length ? (
                          <div className="sm:col-span-2">
                            <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                              Attendees
                            </dt>
                            <dd className="mt-1 break-words text-sm font-medium text-slate-800 dark:text-slate-200">
                              {booking.attendees.map((attendee) => attendee.name).join(", ")}
                            </dd>
                          </div>
                        ) : null}
                      </dl>
                    </div>

                    <div className="flex shrink-0 flex-col items-start gap-3 border-t border-dashed border-slate-200 pt-4 dark:border-white/15 sm:items-end sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
                      <p className="font-display text-2xl font-bold tabular-nums text-slate-950 dark:text-white">
                        {formatINR(booking.total_price)}
                      </p>
                      {canBookAgain ? (
                        <Link
                          to={`/events/${booking.event_id}`}
                          state={{
                            from: "/bookings",
                            bookingDraft: {
                              tickets: booking.tickets,
                              attendees: booking.attendees || [],
                            },
                          }}
                          className="rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 px-5 py-2 text-center text-xs font-semibold uppercase tracking-wider text-white transition-opacity hover:opacity-90"
                        >
                          Book Again
                        </Link>
                      ) : null}
                      {canCancel ? (
                        <button
                          type="button"
                          onClick={() => setTargetBooking(booking)}
                          className="rounded-full border border-rose-500 px-5 py-2 text-xs font-semibold uppercase tracking-wider text-rose-600 transition-colors hover:bg-rose-600 hover:text-white dark:text-rose-400 dark:hover:text-white"
                        >
                          Cancel Booking
                        </button>
                      ) : booking.status === "confirmed" ? (
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          Show started · Closed
                        </span>
                      ) : null}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(targetBooking)}
        title="Cancel this booking?"
        message={
          targetBooking
            ? `This will cancel your ${targetBooking.tickets} ticket(s) for ${targetBooking.event_name} and restore those seats to the public pool.`
            : ""
        }
        confirmLabel="Cancel Booking"
        cancelLabel="Keep Tickets"
        busy={cancelling}
        onConfirm={handleConfirmCancel}
        onClose={() => !cancelling && setTargetBooking(null)}
      />
    </div>
  );
}
