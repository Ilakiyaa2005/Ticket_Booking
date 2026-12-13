import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchUpcomingEvents } from "../../api/events";
import { useAuth } from "../../context/AuthContext";
import { formatINR, getEventDateParts } from "../../utils/formatters";

export function AdminDashboardPage() {
  const { token } = useAuth();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadEvents = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const data = await fetchUpcomingEvents(token);
      setEvents(data);
    } catch (err) {
      setError(err.message || "Could not load dashboard metrics.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const upcomingCount = events.length;
  const soldOutCount = events.filter((e) => e.available_seats <= 0).length;
  const totalSeatsAvailable = events.reduce(
    (sum, e) => sum + Number(e.available_seats || 0),
    0
  );
  const nextFiveEvents = events.slice(0, 5);
  const lowSeatsEvents = events.filter((e) => e.available_seats <= 10);

  if (loading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm"
      >
        <div className="mx-auto mb-3 h-7 w-7 animate-spin rounded-full border-2 border-slate-200 border-t-violet-600" />
        <p className="text-sm text-slate-500">Loading admin dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800"
      >
        <p>{error}</p>
        <button
          type="button"
          onClick={loadEvents}
          className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Real API Summary Cards (All-time total omitted because GET /api/events returns upcoming events only) */}
      <section aria-label="Event inventory summary" className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-violet-100 bg-white p-6 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Upcoming Events
          </p>
          <p className="mt-2 font-display text-4xl font-bold tabular-nums text-slate-900">
            {upcomingCount}
          </p>
        </div>

        <div className="rounded-2xl border border-violet-100 bg-white p-6 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Sold-Out Events
          </p>
          <p className="mt-2 font-display text-4xl font-bold tabular-nums text-rose-600">
            {soldOutCount}
          </p>
        </div>

        <div className="rounded-2xl border border-violet-100 bg-white p-6 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Total Seats Available
          </p>
          <p className="mt-2 font-display text-4xl font-bold tabular-nums text-slate-900">
            {totalSeatsAvailable}
          </p>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Next 5 Events */}
        <section className="rounded-2xl border border-violet-100 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold text-slate-900">
              Next 5 events
            </h2>
            <Link
              to="/admin/events"
              className="text-xs font-semibold text-violet-700 hover:underline"
            >
              Manage all
            </Link>
          </div>

          {nextFiveEvents.length === 0 ? (
            <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-6 text-center">
              <p className="text-sm text-slate-500">No upcoming events scheduled.</p>
              <Link
                to="/admin/events/new"
                className="mt-3 inline-block rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white"
              >
                Add Event
              </Link>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {nextFiveEvents.map((event) => {
                const dateParts = getEventDateParts(event.start_time);
                return (
                  <li key={event.id} className="flex items-center justify-between gap-4 py-3.5">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-900">
                        {event.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {event.event_code} · {dateParts.fullDate}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-semibold tabular-nums text-slate-900">
                        {formatINR(event.ticket_price)}
                      </p>
                      <p className="text-xs text-slate-500">
                        {event.available_seats} seats
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Low Seats (10 or fewer) */}
        <section className="rounded-2xl border border-violet-100 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold text-slate-900">
              Low seats (10 or fewer)
            </h2>
            <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-semibold text-violet-700">
              {lowSeatsEvents.length}
            </span>
          </div>

          {lowSeatsEvents.length === 0 ? (
            <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-6 text-center">
              <p className="text-sm text-slate-500">
                All upcoming events currently have more than 10 seats available.
              </p>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {lowSeatsEvents.map((event) => (
                <li key={event.id} className="flex items-center justify-between gap-4 py-3.5">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900">
                      {event.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {event.event_code} · {event.venue}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        event.available_seats === 0
                          ? "bg-rose-100 text-rose-700"
                          : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      {event.available_seats === 0
                        ? "Sold out"
                        : `${event.available_seats} left`}
                    </span>
                    <Link
                      to="/admin/events"
                      className="rounded-lg border border-violet-200 px-3 py-1.5 text-xs font-semibold text-violet-700 hover:bg-violet-50"
                    >
                      Top up
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
