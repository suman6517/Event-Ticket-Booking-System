import { useEffect, useState } from "react";
import { Armchair, Loader2 } from "lucide-react";

import AdminDialog from "./AdminDialog";
import FormAlert from "../auth/FormAlert";
import { getApiErrorMessage } from "../../utils/apiError";

export default function AddSeatsDialog({ event, onClose, onSubmit }) {
  const [seatsInput, setSeatsInput] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (event) {
      setSeatsInput("");
      setFieldError("");
      setFormError("");
      setSubmitting(false);
    }
  }, [event]);

  const seats = Number(seatsInput);
  const validPreview =
    /^\d+$/.test(seatsInput.trim()) && seats > 0
      ? seats
      : null;

  const handleSubmit = async (submitEvent) => {
    submitEvent.preventDefault();
    if (submitting || !event) return;

    const trimmed = seatsInput.trim();
    if (!/^\d+$/.test(trimmed) || Number(trimmed) <= 0) {
      setFieldError("Enter a positive whole number of seats to add.");
      return;
    }

    setSubmitting(true);
    setFormError("");

    try {
      await onSubmit(event, Number(trimmed));
      onClose();
    } catch (error) {
      setFormError(
        getApiErrorMessage(error, "Adding seats failed. Please try again."),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminDialog
      open={Boolean(event)}
      title="Add seats"
      description={
        event
          ? `Seats are added to ${event.name} — the existing count is never replaced.`
          : undefined
      }
      busy={submitting}
      onClose={onClose}
    >
      {event && (
        <form onSubmit={handleSubmit} noValidate className="mt-6">
          {formError && (
            <div className="mb-5">
              <FormAlert variant="error">{formError}</FormAlert>
            </div>
          )}

          <dl className="space-y-2 rounded-2xl bg-ink-50 px-4 py-3.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-ink-500">Current available seats</dt>
              <dd className="font-semibold text-ink-900">
                {Number(event.availableSeats)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-500">After adding</dt>
              <dd className="font-semibold text-brand-700">
                {validPreview !== null
                  ? Number(event.availableSeats) + validPreview
                  : "—"}
              </dd>
            </div>
          </dl>

          <label className="mt-5 block">
            <span className="mb-1.5 block text-xs font-semibold tracking-wide text-ink-600 uppercase">
              Seats to add
            </span>
            <span className="relative block">
              <Armchair className="pointer-events-none absolute top-1/2 left-3.5 h-4.5 w-4.5 -translate-y-1/2 text-ink-400" />
              <input
                type="number"
                min="1"
                step="1"
                inputMode="numeric"
                value={seatsInput}
                onChange={(e) => {
                  setSeatsInput(e.target.value);
                  if (fieldError) setFieldError("");
                }}
                placeholder="e.g. 50"
                disabled={submitting}
                aria-invalid={Boolean(fieldError)}
                className={`h-12 w-full rounded-xl border bg-white pr-4 pl-11 text-sm text-ink-900 placeholder:text-ink-400 focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 ${
                  fieldError
                    ? "border-red-300 focus:border-red-400 focus:ring-red-100"
                    : "border-ink-200 focus:border-brand-400 focus:ring-brand-100"
                }`}
              />
            </span>
            {fieldError && (
              <span role="alert" className="mt-1.5 block text-sm text-red-600">
                {fieldError}
              </span>
            )}
          </label>

          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="inline-flex h-11 items-center justify-center rounded-full border border-ink-200 bg-white px-5 text-sm font-semibold text-ink-700 transition-colors hover:border-ink-300 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-brand-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4.5 w-4.5 animate-spin" />
                  Adding…
                </>
              ) : (
                "Add seats"
              )}
            </button>
          </div>
        </form>
      )}
    </AdminDialog>
  );
}
