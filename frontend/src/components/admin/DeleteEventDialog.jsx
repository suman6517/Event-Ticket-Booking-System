import { useEffect, useState } from "react";
import { Loader2, TriangleAlert } from "lucide-react";

import AdminDialog from "./AdminDialog";
import FormAlert from "../auth/FormAlert";
import { getApiErrorMessage } from "../../utils/apiError";
import { formatEventDateTime } from "../../utils/eventFormat";

export default function DeleteEventDialog({ event, onClose, onSubmit }) {
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (event) {
      setFormError("");
      setSubmitting(false);
    }
  }, [event]);

  const handleConfirm = async () => {
    if (submitting || !event) return;

    setSubmitting(true);
    setFormError("");

    try {
      await onSubmit(event);
      onClose();
    } catch (error) {
      // Includes the backend 409: events with existing bookings cannot be
      // deleted. The exact backend message is shown; the dialog stays open.
      setFormError(
        getApiErrorMessage(error, "Deleting the event failed. Please try again."),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminDialog
      open={Boolean(event)}
      title="Delete event?"
      busy={submitting}
      onClose={onClose}
    >
      {event && (
        <>
          <span className="mt-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
            <TriangleAlert className="h-6 w-6" />
          </span>

          <p className="mt-4 text-sm leading-relaxed text-ink-600">
            Permanently delete{" "}
            <span className="font-semibold text-ink-900">{event.name}</span>{" "}
            ({event.eventCode}) on {formatEventDateTime(event.dateTime)}?
          </p>
          <p className="mt-2 text-sm text-ink-500">
            Events with existing bookings cannot be deleted — the booking
            record must be preserved. This action cannot be undone.
          </p>

          {formError && (
            <div className="mt-4">
              <FormAlert variant="error">{formError}</FormAlert>
            </div>
          )}

          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="inline-flex h-11 items-center justify-center rounded-full border border-ink-200 bg-white px-5 text-sm font-semibold text-ink-700 transition-colors hover:border-ink-300 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Keep event
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={submitting}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-red-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4.5 w-4.5 animate-spin" />
                  Deleting…
                </>
              ) : (
                "Delete event"
              )}
            </button>
          </div>
        </>
      )}
    </AdminDialog>
  );
}
