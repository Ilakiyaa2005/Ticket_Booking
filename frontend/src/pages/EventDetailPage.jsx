import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { bookTickets } from "../api/bookings";
import { fetchEventById } from "../api/events";
import { IconCalendar, IconMapPin } from "../components/common/Icons";
import {
  ErrorBanner,
  LoadingState,
} from "../components/common/StateFeedback";
import { EventPosterImage } from "../components/events/EventPosterImage";
import { useAuth } from "../context/AuthContext";
import {
  formatINR,
  getEventDateParts,
  hasEventStarted,
} from "../utils/formatters";

export function EventDetailPage() {
  const { id } = useParams();
  const { token, user } = useAuth();
  const location = useLocation();
  const backTo = location.state?.from || "/events";
  const bookingDraft = location.state?.bookingDraft;
  const draftTickets = Number(bookingDraft?.tickets);
  const initialTickets =
    Number.isInteger(draftTickets) && draftTickets > 0 ? draftTickets : 1;
  const initialAttendeeNames = Array.isArray(bookingDraft?.attendees)
    ? bookingDraft.attendees.map((attendee) =>
        typeof attendee?.name === "string" ? attendee.name : ""
      )
    : [];

  const [event, setEvent] = useState(null);
  const [tickets, setTickets] = useState(initialTickets);
  const [bookingStep, setBookingStep] = useState("select");
  const [attendeeNames, setAttendeeNames] = useState(initialAttendeeNames);
  const [loading, setLoading] = useState(true);
  const [bookingBusy, setBookingBusy] = useState(false);
  const [error, setError] = useState("");
  const [bookingReceipt, setBookingReceipt] = useState(null);

  const loadEvent = useCallback(async () => {
    if (!token || !id) return;
    setLoading(true);
    setError("");
    try {
      const data = await fetchEventById(token, id);
      setEvent(data);
    } catch (err) {
      setError(err.message || "Could not load event details.");
    } finally {
      setLoading(false);
    }
  }, [token, id]);

  useEffect(() => {
    loadEvent();
  }, [loadEvent]);

  const handleContinueToAttendees = (e) => {
    e.preventDefault();
    if (!event) return;
    setError("");

    const parsed = Number(tickets);
    if (
      !Number.isInteger(parsed) ||
      parsed < 1 ||
      parsed > event.available_seats
    ) {
      setError(`Choose between 1 and ${event.available_seats} available tickets.`);
      return;
    }

    setBookingStep("attendees");
  };

  const handleContinueToReview = (e) => {
    e.preventDefault();
    const parsed = Number(tickets);
    const names = Array.from({ length: parsed }, (_, index) =>
      (attendeeNames[index] ?? (index === 0 ? user?.name || "" : "")).trim()
    );

    if (names.some((name) => !name)) {
      setError("Enter a name for every ticket holder.");
      return;
    }

    setError("");
    setAttendeeNames(names);
    setBookingStep("review");
  };

  const handleBook = async (e) => {
    e.preventDefault();
    if (!event || bookingStep !== "review") return;
    setError("");

    const parsed = Number(tickets);
    setBookingBusy(true);
    try {
      const receipt = await bookTickets(
        token,
        event.id,
        parsed,
        attendeeNames.slice(0, parsed).map((name) => name.trim())
      );
      setBookingReceipt(receipt);
      setBookingStep("complete");
      setEvent((prev) =>
        prev
          ? { ...prev, available_seats: Math.max(0, prev.available_seats - parsed) }
          : prev
      );
    } catch (err) {
      await loadEvent();
      setError(err.message || "Booking failed. Please try again.");
    } finally {
      setBookingBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <LoadingState label="Loading event details..." />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <ErrorBanner message={error || "Event not found."} onRetry={loadEvent} />
        <Link
          to={backTo}
          className="mt-4 inline-block text-xs font-semibold uppercase tracking-wider text-rose-500 underline dark:text-mint"
        >
          &larr; Back to events
        </Link>
      </div>
    );
  }

  const dateParts = getEventDateParts(event.start_time);
  const soldOut = event.available_seats <= 0;
  const started = hasEventStarted(event.start_time);
  const disabled = soldOut || started || bookingBusy;
  const numericTickets = Number(tickets) > 0 ? Number(tickets) : 0;
  const selectedAttendeeNames = attendeeNames.slice(0, numericTickets);
  const ticketCountValid =
    Number.isInteger(Number(tickets)) &&
    Number(tickets) >= 1 &&
    Number(tickets) <= event.available_seats;
  const totalEstimate = numericTickets * event.ticket_price;
  const currentStep =
    bookingStep === "select"
      ? 1
      : bookingStep === "attendees"
        ? 2
        : bookingStep === "review"
          ? 3
          : 4;
  const stepTitle = {
    select: "Choose your tickets",
    attendees: "Attendee details",
    review: "Review your booking",
    complete: "Booking confirmed",
  }[bookingStep];
  const progressSteps = ["Tickets", "Attendees", "Review", "Done"];

  return (
    <div>
      {/* Large Event Banner */}
      <section className="relative overflow-hidden bg-[#0A0F24]">
        <EventPosterImage
          event={event}
          className="h-72 w-full object-cover opacity-45 sm:h-96"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-cinema via-cinema/70 to-cinema/30"
        />
        <div className="absolute inset-x-0 bottom-0 mx-auto max-w-6xl px-4 pb-10 sm:px-6 lg:px-8">
          <Link
            to={backTo}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-4 py-1.5 text-xs font-semibold text-white backdrop-blur-sm hover:bg-white/20"
          >
            &larr; {backTo === "/bookings" ? "Back to My Bookings" : "Back to Listings"}
          </Link>
          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <span className="rounded-full bg-gradient-to-r from-rose-500 to-indigo-600 px-3.5 py-1 text-xs font-semibold capitalize text-white">
              {event.category}
            </span>
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-slate-200 backdrop-blur-sm">
              Code: {event.event_code}
            </span>
          </div>
          <h1 className="mt-3 font-display text-3xl font-bold text-white sm:text-5xl">
            {event.name}
          </h1>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <div className="grid items-stretch gap-6 lg:grid-cols-12 lg:gap-8">
          <aside className="lg:col-span-5">
            <section className="rounded-3xl border border-violet-100 bg-white p-6 shadow-sm sm:p-7 lg:flex lg:h-full lg:flex-col lg:justify-between">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-violet-700">
                    Event summary
                  </p>
                  <h2 className="mt-3 font-display text-2xl font-bold leading-tight text-slate-950">
                    {event.name}
                  </h2>
                  <p className="mt-2 text-xs font-medium text-slate-500">
                    Event code: {event.event_code}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold capitalize text-violet-700">
                  {event.category}
                </span>
              </div>

              <dl className="mt-6 space-y-5 border-t border-slate-100 pt-5">
                <div className="flex items-start gap-3">
                  <span className="rounded-xl bg-rose-50 p-2 text-rose-500">
                    <IconCalendar className="h-4 w-4" />
                  </span>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Date &amp; time
                    </dt>
                    <dd className="mt-1 text-sm font-semibold text-slate-900">
                      {dateParts.fullDate}
                    </dd>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className="rounded-xl bg-rose-50 p-2 text-rose-500">
                    <IconMapPin className="h-4 w-4" />
                  </span>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Venue
                    </dt>
                    <dd className="mt-1 text-sm font-semibold text-slate-900">
                      {event.venue}
                    </dd>
                  </div>
                </div>
              </dl>

              <div className="mt-6 grid grid-cols-2 gap-3 border-t border-slate-100 pt-5">
                <div className="rounded-2xl bg-emerald-50 p-4">
                  <p className="text-xs font-medium text-emerald-800">
                    Seats available
                  </p>
                  <p
                    className={`mt-1 text-sm font-bold ${
                      soldOut ? "text-rose-600" : "text-emerald-700"
                    }`}
                  >
                    {soldOut ? "Sold out" : event.available_seats}
                  </p>
                </div>
                <div className="rounded-2xl bg-violet-50 p-4">
                  <p className="text-xs font-medium text-violet-700">
                    Price per ticket
                  </p>
                  <p className="mt-1 text-sm font-bold text-violet-900">
                    {formatINR(event.ticket_price)}
                  </p>
                </div>
              </div>
            </section>

          </aside>

          <div className="lg:col-span-7">
            <form
              onSubmit={
                bookingStep === "select"
                  ? handleContinueToAttendees
                  : bookingStep === "attendees"
                    ? handleContinueToReview
                    : handleBook
              }
              className="rounded-3xl border border-violet-100 bg-white p-6 shadow-xl shadow-violet-950/5 sm:p-8"
            >
              <div className="mb-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-widest text-violet-700">
                      Secure checkout
                    </p>
                    <h2 className="mt-2 font-display text-2xl font-bold text-slate-950">
                      {stepTitle}
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      {bookingStep === "select"
                        ? "Select your ticket quantity to get started."
                        : bookingStep === "attendees"
                          ? "Enter the name for each ticket."
                          : bookingStep === "review"
                            ? "Check everything before confirming."
                            : "Your tickets are ready."}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
                    {currentStep} of {progressSteps.length}
                  </span>
                </div>
                <div
                  aria-label="Booking progress"
                  className="relative mt-6"
                >
                  <div
                    aria-hidden="true"
                    className="absolute left-[12.5%] right-[12.5%] top-3.5 h-0.5 bg-violet-100"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute left-[12.5%] top-3.5 h-0.5 bg-violet-600 transition-all"
                    style={{
                      width: `${((currentStep - 1) / (progressSteps.length - 1)) * 75}%`,
                    }}
                  />
                  <ol className="relative grid grid-cols-4 gap-1">
                    {progressSteps.map((step, index) => {
                      const stepNumber = index + 1;
                      const isComplete = stepNumber < currentStep;
                      const isCurrent = stepNumber === currentStep;
                      return (
                        <li
                          key={step}
                          aria-current={isCurrent ? "step" : undefined}
                          className="text-center"
                        >
                          <span
                            className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ring-4 ring-white ${
                              isComplete || isCurrent
                                ? "bg-violet-600 text-white"
                                : "bg-white text-violet-400"
                            }`}
                          >
                            {isComplete ? "✓" : stepNumber}
                          </span>
                          <span
                            className={`mt-2 block text-[10px] font-medium sm:text-xs ${
                              isCurrent || isComplete
                                ? "text-violet-800"
                                : "text-slate-400"
                            }`}
                          >
                            {step}
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              </div>

              {bookingDraft && bookingStep !== "complete" ? (
                <div className="mb-5 rounded-xl border border-violet-100 bg-violet-50/70 px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-violet-800">
                    Previous booking details loaded
                  </p>
                  <p className="mt-1 text-sm text-slate-700">
                    {tickets} ticket{tickets === 1 ? "" : "s"}
                    {selectedAttendeeNames.length
                      ? ` · Attendees: ${selectedAttendeeNames.join(", ")}`
                      : ""}
                  </p>
                </div>
              ) : null}

              {error ? (
                <div className="mb-4">
                  <ErrorBanner message={error} />
                </div>
              ) : null}

              {bookingStep === "select" ? (
                <>
                  <div className="flex items-start justify-between gap-4 rounded-2xl bg-violet-50/80 p-4">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        General admission
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {event.available_seats} seats currently available
                      </p>
                    </div>
                    <p className="shrink-0 font-display text-xl font-bold tabular-nums text-slate-950">
                      {formatINR(event.ticket_price)}
                    </p>
                  </div>

                  <div className="mt-6">
                    <label
                      htmlFor="ticket-qty"
                      className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
                    >
                      Choose ticket quantity
                    </label>
                    <div className="mt-2 flex items-center gap-3">
                      <button
                        type="button"
                        disabled={soldOut || started || Number(tickets) <= 1}
                        onClick={() =>
                          setTickets((value) => Math.max(1, Number(value) - 1))
                        }
                        aria-label="Decrease tickets"
                        className="h-11 w-11 rounded-xl border border-slate-300 text-lg font-bold text-slate-800 transition-colors hover:bg-violet-50 disabled:opacity-40"
                      >
                        -
                      </button>
                      <input
                        id="ticket-qty"
                        type="number"
                        min={1}
                        max={Math.max(1, event.available_seats)}
                        step={1}
                        disabled={soldOut || started}
                        value={tickets}
                        onChange={(e) => {
                          setTickets(e.target.value);
                          setError("");
                        }}
                        className="w-24 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-center text-base font-bold text-slate-950 disabled:opacity-50"
                      />
                      <button
                        type="button"
                        disabled={
                          soldOut ||
                          started ||
                          Number(tickets) >= event.available_seats
                        }
                        onClick={() =>
                          setTickets((value) =>
                            Math.min(event.available_seats, Number(value) + 1)
                          )
                        }
                        aria-label="Increase tickets"
                        className="h-11 w-11 rounded-xl border border-slate-300 text-lg font-bold text-slate-800 transition-colors hover:bg-violet-50 disabled:opacity-40"
                      >
                        +
                      </button>
                      <span className="text-xs text-slate-500">tickets</span>
                    </div>
                    {!ticketCountValid ? (
                      <p className="mt-2 text-xs font-medium text-rose-700">
                        Choose between 1 and {event.available_seats} tickets.
                      </p>
                    ) : null}
                  </div>

                  <div className="mt-6 space-y-3 border-t border-slate-200 pt-5">
                    <div className="flex justify-between text-sm text-slate-600">
                      <span>
                        {numericTickets} × {formatINR(event.ticket_price)}
                      </span>
                      <span className="font-medium text-slate-900">
                        {formatINR(totalEstimate)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-900">
                        Total due
                      </span>
                      <span className="font-display text-2xl font-bold tabular-nums text-violet-800">
                        {formatINR(totalEstimate)}
                      </span>
                    </div>
                  </div>
                </>
              ) : null}

              {bookingStep === "attendees" ? (
                <div>
                  <div className="rounded-2xl bg-violet-50/80 p-4">
                    <p className="text-sm font-semibold text-slate-900">
                      Who is attending?
                    </p>
                    <p className="mt-1 text-xs leading-5 text-slate-600">
                      Add a name for each ticket. Your account name is filled in
                      for the first ticket.
                    </p>
                  </div>
                  <div className="mt-3 flex items-center justify-between rounded-xl border border-violet-100 px-4 py-3 text-sm">
                    <span className="text-slate-600">
                      {tickets} ticket{Number(tickets) === 1 ? "" : "s"}
                    </span>
                    <span className="font-semibold text-violet-800">
                      {formatINR(totalEstimate)}
                    </span>
                  </div>
                  <div className="mt-5 space-y-4">
                    {Array.from({ length: Number(tickets) }, (_, index) => {
                      const inputId = `attendee-name-${index}`;
                      return (
                        <div key={inputId}>
                          <label
                            htmlFor={inputId}
                            className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
                          >
                            Ticket {index + 1} attendee
                          </label>
                          <input
                            id={inputId}
                            type="text"
                            required
                            maxLength={100}
                            autoComplete={index === 0 ? "name" : "off"}
                            value={
                              attendeeNames[index] ??
                              (index === 0 ? user?.name || "" : "")
                            }
                            onChange={(e) => {
                              setAttendeeNames((current) => {
                                const next = [...current];
                                next[index] = e.target.value;
                                return next;
                              });
                              setError("");
                            }}
                            placeholder="Full name"
                            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-200"
                          />
                        </div>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setError("");
                      setBookingStep("select");
                    }}
                    className="mt-5 text-xs font-semibold text-violet-700 hover:underline"
                  >
                    &larr; Change ticket quantity
                  </button>
                </div>
              ) : null}

              {bookingStep === "review" ? (
                <div className="rounded-2xl border border-violet-100 bg-violet-50/60 p-5">
                  <p className="text-sm font-semibold text-slate-900">
                    Review your booking
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Check the event and ticket details before confirming.
                  </p>
                  <dl className="mt-5 space-y-3 text-sm">
                    <div className="flex justify-between gap-4">
                      <dt className="text-slate-500">Event</dt>
                      <dd className="text-right font-medium text-slate-900">
                        {event.name}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-slate-500">Date</dt>
                      <dd className="text-right font-medium text-slate-900">
                        {dateParts.fullDate}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-slate-500">Venue</dt>
                      <dd className="text-right font-medium text-slate-900">
                        {event.venue}
                      </dd>
                    </div>
                    <div className="border-t border-violet-100 pt-3">
                      <dt className="text-slate-500">Attendees</dt>
                      <dd className="mt-1 break-words text-right font-medium text-slate-900">
                        {attendeeNames.join(", ")}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4 border-t border-violet-100 pt-3">
                      <dt className="text-slate-500">
                        {tickets} ticket{Number(tickets) === 1 ? "" : "s"}
                      </dt>
                      <dd className="font-semibold text-slate-900">
                        {formatINR(totalEstimate)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4 border-t border-violet-100 pt-3">
                      <dt className="font-semibold text-slate-900">Total</dt>
                      <dd className="font-display text-xl font-bold text-violet-800">
                        {formatINR(totalEstimate)}
                      </dd>
                    </div>
                  </dl>
                  <button
                    type="button"
                    onClick={() => setBookingStep("attendees")}
                    className="mt-4 block text-xs font-semibold text-violet-700 hover:underline"
                  >
                    &larr; Edit attendee names
                  </button>
                  <button
                    type="button"
                    onClick={() => setBookingStep("select")}
                    className="mt-2 text-xs font-semibold text-violet-700 hover:underline"
                  >
                    &larr; Change ticket quantity
                  </button>
                </div>
              ) : null}

              {bookingStep === "complete" && bookingReceipt ? (
                <div
                  role="status"
                  aria-live="polite"
                  className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5"
                >
                  <p className="font-semibold text-emerald-900">
                    Your tickets are confirmed!
                  </p>
                  <p className="mt-1 text-sm text-emerald-800">
                    {bookingReceipt.tickets} ticket
                    {bookingReceipt.tickets === 1 ? "" : "s"} ·{" "}
                    {formatINR(bookingReceipt.total_price)}
                  </p>
                  {bookingReceipt.attendees?.length ? (
                    <p className="mt-1 text-xs text-emerald-800">
                      For: {bookingReceipt.attendees.map((attendee) => attendee.name).join(", ")}
                    </p>
                  ) : null}
                  <p className="mt-3 text-xs text-emerald-700">
                    Booking reference:{" "}
                    {String(bookingReceipt.id).slice(-8).toUpperCase()}
                  </p>
                  <Link
                    to="/bookings"
                    className="mt-5 inline-flex rounded-full bg-violet-600 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-violet-700"
                  >
                    View My Bookings
                  </Link>
                </div>
              ) : null}

              {bookingStep !== "complete" ? (
                <button
                  type="submit"
                  disabled={
                    disabled ||
                    (bookingStep === "select" && !ticketCountValid)
                  }
                  className="mt-6 w-full rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-white shadow-lg shadow-violet-900/15 transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:from-slate-300 disabled:to-slate-300 disabled:text-slate-500"
                >
                  {started
                    ? "Event Started"
                    : soldOut
                      ? "Sold Out"
                      : bookingBusy
                        ? "Confirming..."
                        : bookingStep === "select"
                          ? "Continue to attendees"
                          : bookingStep === "attendees"
                            ? "Continue to review"
                          : "Confirm Booking"}
                </button>
              ) : null}
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
