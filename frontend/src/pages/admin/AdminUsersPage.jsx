import { useCallback, useEffect, useState } from "react";
import { fetchAdminUsersWithBookings } from "../../api/admin";
import { EmptyState, ErrorBanner, LoadingState } from "../../components/common/StateFeedback";
import { useAuth } from "../../context/AuthContext";
import { formatINR, getEventDateParts } from "../../utils/formatters";

function formatAdminDate(value) {
  return value ? getEventDateParts(value).fullDate : "Not recorded";
}

export function AdminUsersPage() {
  const { token } = useAuth();
  const [users, setUsers] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadUsers = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const data = await fetchAdminUsersWithBookings(token);
      setUsers(data);
    } catch (err) {
      setError(err.message || "Could not load user booking details.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const normalizedQuery = query.trim().toLowerCase();
  const filteredUsers = users.filter((user) => {
    if (!normalizedQuery) return true;
    const bookingDetails = user.bookings
      .map((booking) =>
        [
          booking.event_name,
          booking.event_code,
          booking.event_id,
          booking.venue,
          ...booking.attendees.map((attendee) => attendee.name),
        ].join(" ")
      )
      .join(" ");
    return `${user.name} ${user.email} ${user.id} ${bookingDetails}`
      .toLowerCase()
      .includes(normalizedQuery);
  });

  const bookingCount = users.reduce(
    (total, user) => total + user.bookings.length,
    0
  );
  const confirmedTickets = users.reduce(
    (total, user) =>
      total +
      user.bookings
        .filter((booking) => booking.status === "confirmed")
        .reduce((userTotal, booking) => userTotal + booking.tickets, 0),
    0
  );

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-violet-700">
          Administration
        </p>
        <h2 className="mt-1 font-display text-3xl font-bold text-slate-950">
          Users &amp; Bookings
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Review customer accounts and their complete booking histories.
        </p>
      </div>

      <ErrorBanner message={error} onRetry={loadUsers} />

      {!loading && !error ? (
        <section
          aria-label="User and booking totals"
          className="grid gap-4 sm:grid-cols-3"
        >
          <div className="rounded-2xl border border-violet-100 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Customers
            </p>
            <p className="mt-2 font-display text-3xl font-bold tabular-nums text-slate-950">
              {users.length}
            </p>
          </div>
          <div className="rounded-2xl border border-violet-100 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Booking records
            </p>
            <p className="mt-2 font-display text-3xl font-bold tabular-nums text-slate-950">
              {bookingCount}
            </p>
          </div>
          <div className="rounded-2xl border border-violet-100 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Confirmed tickets
            </p>
            <p className="mt-2 font-display text-3xl font-bold tabular-nums text-emerald-700">
              {confirmedTickets}
            </p>
          </div>
        </section>
      ) : null}

      <div className="rounded-2xl border border-violet-100 bg-white p-5 shadow-sm">
        <label
          htmlFor="admin-users-search"
          className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
        >
          Search customers or bookings
        </label>
        <input
          id="admin-users-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Name, email, event, attendee, or booking ID..."
          className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400"
        />
        {!loading && !error ? (
          <p className="mt-2 text-xs text-slate-500" aria-live="polite">
            Showing {filteredUsers.length} of {users.length} customers
          </p>
        ) : null}
      </div>

      {loading ? (
        <LoadingState label="Loading customer accounts and bookings..." />
      ) : error ? null : filteredUsers.length === 0 ? (
        <EmptyState
          title={users.length === 0 ? "No customers yet" : "No matching customers"}
          description={
            users.length === 0
              ? "Registered customer accounts will appear here."
              : "Try searching by customer name, email, event, or attendee."
          }
        />
      ) : (
        <ul className="space-y-5">
          {filteredUsers.map((user) => (
            <li
              key={user.id}
              className="overflow-hidden rounded-2xl border border-violet-100 bg-white shadow-sm"
            >
              <section className="p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-violet-700">
                      Customer account
                    </p>
                    <h3 className="mt-1 font-display text-xl font-bold text-slate-950">
                      {user.name}
                    </h3>
                    <p className="mt-1 break-all text-sm text-slate-600">
                      {user.email}
                    </p>
                  </div>
                  <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-800">
                    {user.bookings.length} booking
                    {user.bookings.length === 1 ? "" : "s"}
                  </span>
                </div>

                <dl className="mt-5 grid gap-3 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      User ID
                    </dt>
                    <dd className="mt-1 break-all font-mono text-xs text-slate-700">
                      {user.id}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Account created
                    </dt>
                    <dd className="mt-1 text-slate-800">
                      {formatAdminDate(user.created_at)}
                    </dd>
                  </div>
                </dl>

                <div className="mt-6">
                  <h4 className="text-sm font-bold text-slate-900">
                    Booking history
                  </h4>
                  {user.bookings.length === 0 ? (
                    <p className="mt-3 rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-500">
                      This customer has no bookings yet.
                    </p>
                  ) : (
                    <ul className="mt-3 space-y-3">
                      {user.bookings.map((booking) => (
                        <li
                          key={booking.id}
                          className="rounded-xl border border-slate-200 p-4 sm:p-5"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <p className="text-xs font-medium text-slate-500">
                                Event code: {booking.event_code}
                              </p>
                              <h5 className="mt-1 font-semibold text-slate-950">
                                {booking.event_name}
                              </h5>
                            </div>
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                                booking.status === "confirmed"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {booking.status}
                            </span>
                          </div>

                          <dl className="mt-4 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2 xl:grid-cols-3">
                            <div>
                              <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Booking ID
                              </dt>
                              <dd className="mt-1 break-all font-mono text-xs text-slate-700">
                                {booking.id}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Venue
                              </dt>
                              <dd className="mt-1 text-sm text-slate-800">
                                {booking.venue}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Event date &amp; time
                              </dt>
                              <dd className="mt-1 text-sm text-slate-800">
                                {formatAdminDate(booking.event_start_time)}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Booked at
                              </dt>
                              <dd className="mt-1 text-sm text-slate-800">
                                {formatAdminDate(booking.booked_at)}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Tickets &amp; price each
                              </dt>
                              <dd className="mt-1 text-sm text-slate-800">
                                {booking.tickets} × {formatINR(booking.ticket_price)}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Total amount
                              </dt>
                              <dd className="mt-1 text-sm font-bold text-slate-950">
                                {formatINR(booking.total_price)}
                              </dd>
                            </div>
                            {booking.cancelled_at ? (
                              <div>
                                <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                  Cancelled at
                                </dt>
                                <dd className="mt-1 text-sm text-slate-800">
                                  {formatAdminDate(booking.cancelled_at)}
                                </dd>
                              </div>
                            ) : null}
                          </dl>

                          <div className="mt-4 rounded-lg bg-violet-50/70 p-3">
                            <p className="text-xs font-semibold uppercase tracking-wider text-violet-800">
                              Attendees
                            </p>
                            <p className="mt-1 text-sm text-slate-800">
                              {booking.attendees.length
                                ? booking.attendees
                                    .map((attendee) => attendee.name)
                                    .join(", ")
                                : "No attendee names recorded"}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </section>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
