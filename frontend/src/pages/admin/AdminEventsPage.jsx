import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { addEventSeats } from "../../api/bookings";
import { deleteEvent, fetchUpcomingEvents } from "../../api/events";
import { AddSeatsModal } from "../../components/admin/AddSeatsModal";
import { AdminConfirmDialog } from "../../components/admin/AdminConfirmDialog";
import { useAuth } from "../../context/AuthContext";
import {
  formatINR,
  getEventDateParts,
  hasEventStarted,
} from "../../utils/formatters";

function getEventStatus(event) {
  if (hasEventStarted(event.start_time)) return "Started";
  if (event.available_seats <= 0) return "Sold out";
  return "Upcoming";
}

export function AdminEventsPage() {
  const { token } = useAuth();

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [seatTarget, setSeatTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadEvents = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const data = await fetchUpcomingEvents(token);
      setEvents(data);
    } catch (err) {
      setError(err.message || "Could not load events.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const handleAddSeatsConfirm = async (eventId, seats) => {
    setError("");
    setSuccess("");
    const updated = await addEventSeats(token, eventId, seats);
    setEvents((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
    setSuccess(
      `Added ${seats} seat(s) to "${updated.name}". New total: ${updated.available_seats}.`
    );
    setSeatTarget(null);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError("");
    setSuccess("");
    try {
      await deleteEvent(token, deleteTarget.id);
      setEvents((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setSuccess(`Deleted "${deleteTarget.name}" (${deleteTarget.event_code}).`);
      setDeleteTarget(null);
    } catch (err) {
      setError(err.message || "Could not delete event.");
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const normalizedQuery = query.trim().toLowerCase();
  const filteredEvents = events.filter((event) => {
    const status = getEventStatus(event);
    const matchesQuery =
      !normalizedQuery ||
      event.name.toLowerCase().includes(normalizedQuery) ||
      event.venue.toLowerCase().includes(normalizedQuery) ||
      event.event_code.toLowerCase().includes(normalizedQuery);
    const matchesCategory =
      !categoryFilter || event.category.toLowerCase() === categoryFilter;
    const matchesStatus = !statusFilter || status === statusFilter;
    return matchesQuery && matchesCategory && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-violet-100 bg-white p-5 shadow-sm lg:flex-row lg:items-end">
        <div className="grid flex-1 gap-3 sm:grid-cols-3">
          <div>
            <label
              htmlFor="admin-search"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
            >
              Search
            </label>
            <input
              id="admin-search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Name, venue, or code..."
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400"
            />
          </div>

          <div>
            <label
              htmlFor="admin-filter-category"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
            >
              Category
            </label>
            <select
              id="admin-filter-category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm text-slate-900"
            >
              <option value="">All categories</option>
              <option value="concert">Concert</option>
              <option value="conference">Conference</option>
              <option value="sports">Sports</option>
              <option value="theatre">Theatre</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="admin-filter-status"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
            >
              Status
            </label>
            <select
              id="admin-filter-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm text-slate-900"
            >
              <option value="">All statuses</option>
              <option value="Upcoming">Upcoming</option>
              <option value="Sold out">Sold out</option>
              <option value="Started">Started</option>
            </select>
          </div>
        </div>

        <Link
          to="/admin/events/new"
          className="shrink-0 rounded-xl bg-violet-600 px-5 py-2.5 text-center text-xs font-semibold uppercase tracking-wider text-white hover:bg-violet-700"
        >
          Add Event
        </Link>
      </div>

      {error ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <p>{error}</p>
          <button
            type="button"
            onClick={loadEvents}
            className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white"
          >
            Retry
          </button>
        </div>
      ) : null}

      {success ? (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <p>{success}</p>
          <button
            type="button"
            onClick={() => setSuccess("")}
            className="text-xs font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {/* Events Table */}
      {loading ? (
        <div
          role="status"
          aria-live="polite"
          className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm"
        >
          <div className="mx-auto mb-3 h-7 w-7 animate-spin rounded-full border-2 border-slate-200 border-t-violet-600" />
          <p className="text-sm text-slate-500">Loading events...</p>
        </div>
      ) : filteredEvents.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
          <h2 className="font-display text-2xl font-bold text-slate-900">
            No matching events
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            {events.length === 0
              ? "No upcoming events are published yet."
              : "Try adjusting your search or filter selections."}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-violet-100 bg-white shadow-sm">
          <table className="w-full min-w-[900px] text-left text-sm">
            <caption className="visually-hidden">
              Admin event management table
            </caption>
            <thead className="border-b border-violet-100 bg-violet-50/60 text-xs font-semibold uppercase tracking-wider text-slate-600">
              <tr>
                <th scope="col" className="px-5 py-3.5">Code</th>
                <th scope="col" className="px-5 py-3.5">Name</th>
                <th scope="col" className="px-5 py-3.5">Category</th>
                <th scope="col" className="px-5 py-3.5">Venue</th>
                <th scope="col" className="px-5 py-3.5">Date &amp; Time</th>
                <th scope="col" className="px-5 py-3.5">Price</th>
                <th scope="col" className="px-5 py-3.5">Seats</th>
                <th scope="col" className="px-5 py-3.5">Status</th>
                <th scope="col" className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredEvents.map((event) => {
                const status = getEventStatus(event);
                const dateParts = getEventDateParts(event.start_time);

                return (
                  <tr key={event.id} className="hover:bg-violet-50/50">
                    <td className="px-5 py-4 text-xs font-semibold text-violet-700">
                      {event.event_code}
                    </td>
                    <td className="px-5 py-4 font-semibold text-slate-900">
                      {event.name}
                    </td>
                    <td className="px-5 py-4 capitalize text-slate-700">
                      {event.category}
                    </td>
                    <td className="px-5 py-4 text-slate-700">{event.venue}</td>
                    <td className="px-5 py-4 text-xs text-slate-600">
                      {dateParts.fullDate}
                    </td>
                    <td className="px-5 py-4 font-semibold tabular-nums text-slate-900">
                      {formatINR(event.ticket_price)}
                    </td>
                    <td className="px-5 py-4 font-semibold tabular-nums text-slate-900">
                      {event.available_seats}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                          status === "Upcoming"
                            ? "bg-emerald-100 text-emerald-700"
                            : status === "Sold out"
                              ? "bg-rose-100 text-rose-700"
                              : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          to={`/admin/events/${event.id}/edit`}
                          className="rounded-lg border border-violet-200 px-3 py-1.5 text-xs font-semibold text-violet-700 hover:bg-violet-50"
                        >
                          Edit
                        </Link>
                        <button
                          type="button"
                          onClick={() => setSeatTarget(event)}
                          className="rounded-lg border border-violet-200 px-3 py-1.5 text-xs font-semibold text-violet-700 hover:bg-violet-50"
                        >
                          Add Seats
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(event)}
                          className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-600 hover:text-white"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <AddSeatsModal
        event={seatTarget}
        onConfirm={handleAddSeatsConfirm}
        onClose={() => setSeatTarget(null)}
      />

      <AdminConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete event?"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name}" (${deleteTarget.event_code})? This action cannot be undone.`
            : ""
        }
        confirmLabel="Delete Event"
        cancelLabel="Cancel"
        busy={deleting}
        onConfirm={handleDeleteConfirm}
        onClose={() => !deleting && setDeleteTarget(null)}
      />
    </div>
  );
}
