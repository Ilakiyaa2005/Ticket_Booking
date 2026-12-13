import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { createEvent, fetchEventById, updateEvent } from "../../api/events";
import { EventForm } from "../../components/admin/EventForm";
import { useAuth } from "../../context/AuthContext";

export function AdminEventFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { token } = useAuth();
  const navigate = useNavigate();

  const [initialEvent, setInitialEvent] = useState(null);
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  const [codeError, setCodeError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [formKey, setFormKey] = useState(0);

  const loadExistingEvent = useCallback(async () => {
    if (!isEdit || !token || !id) return;
    setLoading(true);
    setLoadError("");
    try {
      const data = await fetchEventById(token, id);
      setInitialEvent(data);
    } catch (err) {
      setLoadError(err.message || "Could not load event details.");
    } finally {
      setLoading(false);
    }
  }, [isEdit, token, id]);

  useEffect(() => {
    if (isEdit) {
      loadExistingEvent();
    } else {
      setInitialEvent(null);
      setLoading(false);
    }
  }, [isEdit, loadExistingEvent]);

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    setServerError("");
    setCodeError("");
    setSuccessMessage("");

    try {
      if (isEdit) {
        const updated = await updateEvent(token, id, payload);
        setInitialEvent(updated);
        setSuccessMessage(
          `Saved changes for "${updated.name}" (${updated.event_code}).`
        );
      } else {
        const created = await createEvent(token, payload);
        setFormKey((k) => k + 1);
        setSuccessMessage(
          `Published "${created.name}" (${created.event_code}) successfully.`
        );
      }
    } catch (err) {
      const msg = err.message || "Could not save event.";
      if (
        err.status === 409 ||
        msg.toLowerCase().includes("already exists") ||
        msg.toLowerCase().includes("code")
      ) {
        setCodeError(msg);
      } else {
        setServerError(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm"
      >
        <div className="mx-auto mb-3 h-7 w-7 animate-spin rounded-full border-2 border-slate-200 border-t-violet-600" />
        <p className="text-sm text-slate-500">Loading event...</p>
      </div>
    );
  }

  if (isEdit && loadError) {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800"
      >
        <p>{loadError}</p>
        <button
          type="button"
          onClick={loadExistingEvent}
          className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl">
      <EventForm
        key={formKey}
        initialEvent={initialEvent}
        onSubmit={handleSubmit}
        submitLabel={isEdit ? "Save Changes" : "Create Event"}
        submitting={submitting}
        serverError={serverError}
        codeError={codeError}
        successMessage={successMessage}
        onCancel={() => navigate("/admin/events")}
      />
    </div>
  );
}
