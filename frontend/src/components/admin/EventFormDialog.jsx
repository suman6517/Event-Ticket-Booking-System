import { useEffect, useMemo, useState } from "react";
import { Loader2, Save } from "lucide-react";

import AdminDialog from "./AdminDialog";
import FormAlert from "../auth/FormAlert";
import { getApiErrorMessage } from "../../utils/apiError";

const CATEGORY_SUGGESTIONS = ["concert", "conference", "sports", "theatre"];

const inputClass = (hasError) =>
  `h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-ink-900 placeholder:text-ink-400 focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 ${
    hasError
      ? "border-red-300 focus:border-red-400 focus:ring-red-100"
      : "border-ink-200 focus:border-brand-400 focus:ring-brand-100"
  }`;

const labelClass =
  "mb-1.5 block text-xs font-semibold tracking-wide text-ink-600 uppercase";

/** Event ISO datetime → value for <input type="datetime-local"> (local time). */
const toLocalInputValue = (isoValue) => {
  const date = new Date(isoValue);
  if (Number.isNaN(date.getTime())) return "";

  const pad = (n) => String(n).padStart(2, "0");
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
};

const emptyValues = {
  eventCode: "",
  name: "",
  venue: "",
  category: "",
  dateTime: "",
  ticketPrice: "",
  availableSeats: "",
};

const valuesFromEvent = (event) =>
  event
    ? {
        eventCode: event.eventCode || "",
        name: event.name || "",
        venue: event.venue || "",
        category: event.category || "",
        dateTime: toLocalInputValue(event.dateTime),
        ticketPrice: String(event.ticketPrice ?? ""),
        availableSeats: String(event.availableSeats ?? ""),
      }
    : emptyValues;

const validateStringField = (value, label) => {
  const trimmed = value.trim();
  if (!trimmed) return `${label} is required.`;
  if (trimmed.length > 255)
    return `${label} must be at most 255 characters.`;
  return "";
};

const validateValues = (values, { requireFutureDate }) => {
  const errors = {
    eventCode: validateStringField(values.eventCode, "Event code"),
    name: validateStringField(values.name, "Event name"),
    venue: validateStringField(values.venue, "Venue"),
    category: validateStringField(values.category, "Category"),
    dateTime: "",
    ticketPrice: "",
    availableSeats: "",
  };

  if (!values.dateTime) {
    errors.dateTime = "Date and time is required.";
  } else if (requireFutureDate) {
    const time = new Date(values.dateTime).getTime();
    if (Number.isNaN(time) || time <= Date.now()) {
      errors.dateTime = "Date and time must be in the future.";
    }
  }

  const price = Number(values.ticketPrice);
  if (values.ticketPrice === "" || !Number.isFinite(price)) {
    errors.ticketPrice = "Ticket price is required.";
  } else if (price <= 0) {
    errors.ticketPrice = "Ticket price must be greater than zero.";
  } else if (price > 99999999.99) {
    errors.ticketPrice = "Ticket price is too large.";
  }

  const seats = Number(values.availableSeats);
  if (values.availableSeats === "" || !Number.isInteger(seats)) {
    errors.availableSeats = "Available seats must be a whole number.";
  } else if (seats <= 0) {
    errors.availableSeats = "Available seats must be at least 1.";
  }

  return errors;
};

/**
 * Create/edit event form. In edit mode only changed fields are submitted
 * (the backend update schema is partial), which also lets a past event's
 * details be edited without re-sending its past dateTime.
 * onSubmit(payload) should throw on failure; the dialog converts the
 * error to a friendly inline message.
 */
export default function EventFormDialog({ open, event, onClose, onSubmit }) {
  const isEdit = Boolean(event);
  const initialValues = useMemo(
    () => valuesFromEvent(event),
    // Recompute per open/event change only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [open, event?.id],
  );

  const [values, setValues] = useState(initialValues);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setValues(initialValues);
      setFieldErrors({});
      setFormError("");
      setSubmitting(false);
    }
  }, [open, initialValues]);

  const setField = (key, value) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: "" }));
    }
  };

  const buildPayload = () => {
    const dateTimeChanged = values.dateTime !== initialValues.dateTime;
    const errors = validateValues(values, {
      requireFutureDate: !isEdit || dateTimeChanged,
    });
    setFieldErrors(errors);

    if (Object.values(errors).some(Boolean)) {
      return null;
    }

    const payload = {
      eventCode: values.eventCode.trim(),
      name: values.name.trim(),
      venue: values.venue.trim(),
      category: values.category.trim(),
      dateTime: new Date(values.dateTime).toISOString(),
      ticketPrice: Number(values.ticketPrice),
      availableSeats: Number(values.availableSeats),
    };

    if (!isEdit) {
      return payload;
    }

    const changed = {};
    for (const key of Object.keys(payload)) {
      const initial =
        key === "dateTime"
          ? initialValues.dateTime
            ? new Date(initialValues.dateTime).toISOString()
            : ""
          : initialValues[key];
      const initialComparable =
        key === "ticketPrice" || key === "availableSeats"
          ? Number(initial)
          : initial;

      if (payload[key] !== initialComparable) {
        changed[key] = payload[key];
      }
    }

    return changed;
  };

  const handleSubmit = async (submitEvent) => {
    submitEvent.preventDefault();
    if (submitting) return;

    const payload = buildPayload();
    if (!payload) return;

    if (isEdit && Object.keys(payload).length === 0) {
      setFormError("No changes to save. Edit a field first.");
      return;
    }

    setSubmitting(true);
    setFormError("");

    try {
      await onSubmit(payload);
      onClose();
    } catch (error) {
      setFormError(
        getApiErrorMessage(error, "Saving the event failed. Please try again."),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const fields = [
    { key: "eventCode", label: "Event code", placeholder: "e.g. EVT-2026-001" },
    { key: "name", label: "Event name", placeholder: "e.g. Java Summit" },
    { key: "venue", label: "Venue", placeholder: "e.g. Kathmandu Hall" },
  ];

  return (
    <AdminDialog
      open={open}
      title={isEdit ? "Edit event" : "Create event"}
      description={
        isEdit
          ? "Only changed fields are sent to the backend."
          : "All fields are required. Event codes must be unique."
      }
      busy={submitting}
      onClose={onClose}
      wide
    >
      <form onSubmit={handleSubmit} noValidate className="mt-6">
        {formError && (
          <div className="mb-5">
            <FormAlert variant="error">{formError}</FormAlert>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map(({ key, label, placeholder }) => (
            <label key={key} className="block">
              <span className={labelClass}>{label}</span>
              <input
                type="text"
                value={values[key]}
                onChange={(e) => setField(key, e.target.value)}
                placeholder={placeholder}
                disabled={submitting}
                aria-invalid={Boolean(fieldErrors[key])}
                className={inputClass(fieldErrors[key])}
              />
              {fieldErrors[key] && (
                <span role="alert" className="mt-1.5 block text-sm text-red-600">
                  {fieldErrors[key]}
                </span>
              )}
            </label>
          ))}

          <label className="block">
            <span className={labelClass}>Category</span>
            <input
              type="text"
              list="event-category-suggestions"
              value={values.category}
              onChange={(e) => setField("category", e.target.value)}
              placeholder="e.g. concert"
              disabled={submitting}
              aria-invalid={Boolean(fieldErrors.category)}
              className={inputClass(fieldErrors.category)}
            />
            <datalist id="event-category-suggestions">
              {CATEGORY_SUGGESTIONS.map((category) => (
                <option key={category} value={category} />
              ))}
            </datalist>
            {fieldErrors.category && (
              <span role="alert" className="mt-1.5 block text-sm text-red-600">
                {fieldErrors.category}
              </span>
            )}
          </label>

          <label className="block">
            <span className={labelClass}>Date &amp; time</span>
            <input
              type="datetime-local"
              value={values.dateTime}
              onChange={(e) => setField("dateTime", e.target.value)}
              disabled={submitting}
              aria-invalid={Boolean(fieldErrors.dateTime)}
              className={inputClass(fieldErrors.dateTime)}
            />
            {fieldErrors.dateTime ? (
              <span role="alert" className="mt-1.5 block text-sm text-red-600">
                {fieldErrors.dateTime}
              </span>
            ) : (
              <span className="mt-1.5 block text-xs text-ink-400">
                Must be in the future.
              </span>
            )}
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className={labelClass}>Ticket price (Rs.)</span>
              <input
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                value={values.ticketPrice}
                onChange={(e) => setField("ticketPrice", e.target.value)}
                placeholder="49.99"
                disabled={submitting}
                aria-invalid={Boolean(fieldErrors.ticketPrice)}
                className={inputClass(fieldErrors.ticketPrice)}
              />
              {fieldErrors.ticketPrice && (
                <span role="alert" className="mt-1.5 block text-sm text-red-600">
                  {fieldErrors.ticketPrice}
                </span>
              )}
            </label>

            <label className="block">
              <span className={labelClass}>Available seats</span>
              <input
                type="number"
                min="1"
                step="1"
                inputMode="numeric"
                value={values.availableSeats}
                onChange={(e) => setField("availableSeats", e.target.value)}
                placeholder="100"
                disabled={submitting}
                aria-invalid={Boolean(fieldErrors.availableSeats)}
                className={inputClass(fieldErrors.availableSeats)}
              />
              {fieldErrors.availableSeats && (
                <span role="alert" className="mt-1.5 block text-sm text-red-600">
                  {fieldErrors.availableSeats}
                </span>
              )}
            </label>
          </div>
        </div>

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
                Saving…
              </>
            ) : (
              <>
                <Save className="h-4.5 w-4.5" />
                {isEdit ? "Save changes" : "Create event"}
              </>
            )}
          </button>
        </div>
      </form>
    </AdminDialog>
  );
}
