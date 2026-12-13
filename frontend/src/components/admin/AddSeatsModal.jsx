import { useEffect, useId, useRef, useState } from "react";

export function AddSeatsModal({ event, onConfirm, onClose }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const inputId = useId();

  const [seatsInput, setSeatsInput] = useState("10");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (event && !dialog.open) {
      setSeatsInput("10");
      setError("");
      setBusy(false);
      dialog.returnValue = "";
      dialog.showModal();
    } else if (!event && dialog.open) {
      dialog.close();
    }
  }, [event]);

  const parsedSeats = Number(seatsInput);
  const isValidWholeNumber = Number.isInteger(parsedSeats) && parsedSeats >= 1;
  const currentSeats = event ? event.available_seats : 0;
  const projectedTotal = isValidWholeNumber
    ? currentSeats + parsedSeats
    : currentSeats;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!event || busy) return;

    if (!isValidWholeNumber) {
      setError("Please enter a whole number of at least 1 seat.");
      return;
    }

    setError("");
    setBusy(true);
    try {
      await onConfirm(event.id, parsedSeats);
    } catch (err) {
      setError(err.message || "Could not add seats.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={() => !busy && onClose()}
      className="w-full max-w-md rounded-2xl border border-violet-100 bg-white p-6 font-sans text-slate-900 shadow-2xl"
    >
      <h1 id={titleId} className="font-display text-2xl font-bold text-slate-900">
        Add Seats
      </h1>
      {event ? (
        <p className="mt-1 text-sm text-slate-500">
          {event.name} ({event.event_code})
        </p>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div>
            <p className="text-xs text-slate-500">Current seats</p>
            <p className="mt-1 text-xl font-bold tabular-nums text-slate-900">
              {currentSeats}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">New total</p>
            <p className="mt-1 text-xl font-bold tabular-nums text-violet-700">
              {projectedTotal}
            </p>
          </div>
        </div>

        <div>
          <label
            htmlFor={inputId}
            className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
          >
            Seats to add
          </label>
          <input
            id={inputId}
            type="number"
            min={1}
            step={1}
            required
            autoFocus
            value={seatsInput}
            onChange={(e) => setSeatsInput(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900"
          />
          {error ? (
            <p role="alert" className="mt-1.5 text-xs font-medium text-rose-700">
              {error}
            </p>
          ) : null}
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className="rounded-xl bg-violet-600 px-5 py-2 text-xs font-semibold text-white hover:bg-violet-700 disabled:opacity-60"
          >
            {busy ? "Adding..." : "Add Seats"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
