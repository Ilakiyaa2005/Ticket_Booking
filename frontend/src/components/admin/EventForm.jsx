import { useEffect, useState } from "react";

const INITIAL_VALUES = {
  event_code: "",
  name: "",
  venue: "",
  category: "concert",
  start_time: "",
  ticket_price: "",
  available_seats: "",
};

function toDatetimeLocalValue(isoString) {
  const date = new Date(isoString);
  const offsetMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

export function EventForm({
  initialEvent = null,
  onSubmit,
  submitLabel,
  submitting = false,
  serverError = "",
  codeError = "",
  successMessage = "",
  onCancel,
}) {
  const isEdit = Boolean(initialEvent);
  const [values, setValues] = useState(INITIAL_VALUES);
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (initialEvent) {
      setValues({
        event_code: initialEvent.event_code || "",
        name: initialEvent.name || "",
        venue: initialEvent.venue || "",
        category: initialEvent.category || "concert",
        start_time: initialEvent.start_time
          ? toDatetimeLocalValue(initialEvent.start_time)
          : "",
        ticket_price:
          initialEvent.ticket_price !== undefined
            ? String(initialEvent.ticket_price)
            : "",
        available_seats:
          initialEvent.available_seats !== undefined
            ? String(initialEvent.available_seats)
            : "",
      });
    } else {
      setValues(INITIAL_VALUES);
    }
    setFieldErrors({});
  }, [initialEvent]);

  const validate = () => {
    const errors = {};
    if (!values.event_code.trim()) errors.event_code = "Event code is required.";
    if (!values.name.trim()) errors.name = "Event name is required.";
    if (!values.venue.trim()) errors.venue = "Venue is required.";
    if (!values.category.trim()) errors.category = "Category is required.";

    if (!values.start_time) {
      errors.start_time = "Date and time are required.";
    } else if (!isEdit && new Date(values.start_time).getTime() <= Date.now()) {
      errors.start_time = "New events must be scheduled in the future.";
    }

    const price = Number(values.ticket_price);
    if (values.ticket_price === "" || Number.isNaN(price) || price < 0) {
      errors.ticket_price = "Ticket price must be 0 or greater.";
    }

    const seats = Number(values.available_seats);
    const minSeats = isEdit ? 0 : 1;
    if (
      values.available_seats === "" ||
      !Number.isInteger(seats) ||
      seats < minSeats
    ) {
      errors.available_seats = isEdit
        ? "Seats must be a whole number (0 or more)."
        : "Seats must be a whole number of at least 1.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting || !validate()) return;

    await onSubmit({
      event_code: values.event_code.trim().toUpperCase(),
      name: values.name.trim(),
      venue: values.venue.trim(),
      category: values.category,
      start_time: new Date(values.start_time).toISOString(),
      ticket_price: Number(values.ticket_price),
      available_seats: Number(values.available_seats),
    });
  };

  const displayedCodeError = codeError || fieldErrors.event_code;

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-2xl border border-violet-100 bg-white p-6 shadow-sm sm:p-8"
    >
      {serverError ? (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
        >
          {serverError}
        </div>
      ) : null}

      {successMessage ? (
        <div
          role="status"
          aria-live="polite"
          className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          {successMessage}
        </div>
      ) : null}

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label
            htmlFor="admin-evt-code"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
          >
            Event Code
          </label>
          <input
            id="admin-evt-code"
            type="text"
            required
            aria-invalid={Boolean(displayedCodeError)}
            aria-describedby={displayedCodeError ? "evt-code-error" : undefined}
            value={values.event_code}
            onChange={(e) => setValues({ ...values, event_code: e.target.value })}
            placeholder="MUM-NH7-26"
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm uppercase text-slate-900 placeholder:text-slate-400"
          />
          {displayedCodeError ? (
            <p id="evt-code-error" role="alert" className="mt-1.5 text-xs font-medium text-rose-700">
              {displayedCodeError}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="admin-evt-name"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
          >
            Event Name
          </label>
          <input
            id="admin-evt-name"
            type="text"
            required
            value={values.name}
            onChange={(e) => setValues({ ...values, name: e.target.value })}
            placeholder="NH7 Weekender Mumbai"
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400"
          />
          {fieldErrors.name ? (
            <p className="mt-1.5 text-xs font-medium text-rose-700">{fieldErrors.name}</p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="admin-evt-venue"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
          >
            Venue
          </label>
          <input
            id="admin-evt-venue"
            type="text"
            required
            value={values.venue}
            onChange={(e) => setValues({ ...values, venue: e.target.value })}
            placeholder="Jio World Garden, Mumbai"
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400"
          />
          {fieldErrors.venue ? (
            <p className="mt-1.5 text-xs font-medium text-rose-700">{fieldErrors.venue}</p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="admin-evt-category"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
          >
            Category
          </label>
          <select
            id="admin-evt-category"
            value={values.category}
            onChange={(e) => setValues({ ...values, category: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900"
          >
            <option value="concert">Concert</option>
            <option value="conference">Conference</option>
            <option value="sports">Sports</option>
            <option value="theatre">Theatre</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="admin-evt-time"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
          >
            Date &amp; Time (Local)
          </label>
          <input
            id="admin-evt-time"
            type="datetime-local"
            required
            value={values.start_time}
            onChange={(e) => setValues({ ...values, start_time: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900"
          />
          {fieldErrors.start_time ? (
            <p className="mt-1.5 text-xs font-medium text-rose-700">{fieldErrors.start_time}</p>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="admin-evt-price"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
            >
              Ticket Price (INR)
            </label>
            <input
              id="admin-evt-price"
              type="number"
              min={0}
              step="0.01"
              required
              value={values.ticket_price}
              onChange={(e) => setValues({ ...values, ticket_price: e.target.value })}
              placeholder="1499"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400"
            />
            {fieldErrors.ticket_price ? (
              <p className="mt-1.5 text-xs font-medium text-rose-700">
                {fieldErrors.ticket_price}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="admin-evt-seats"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
            >
              Available Seats
            </label>
            <input
              id="admin-evt-seats"
              type="number"
              min={isEdit ? 0 : 1}
              step={1}
              required
              value={values.available_seats}
              onChange={(e) => setValues({ ...values, available_seats: e.target.value })}
              placeholder="150"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400"
            />
            {fieldErrors.available_seats ? (
              <p className="mt-1.5 text-xs font-medium text-rose-700">
                {fieldErrors.available_seats}
              </p>
            ) : null}
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-slate-200 pt-5">
        {onCancel ? (
          <button
            type="button"
            disabled={submitting}
            onClick={onCancel}
            className="rounded-xl border border-slate-300 px-5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
        ) : null}
        <button
          type="submit"
          disabled={submitting}
          className="rounded-xl bg-violet-600 px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? "Saving..." : submitLabel}
        </button>
      </div>
    </form>
  );
}
