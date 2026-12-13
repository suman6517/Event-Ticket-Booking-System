import { useEffect } from "react";
import { CircleAlert, Loader2, TriangleAlert, X } from "lucide-react";

import FormAlert from "../auth/FormAlert";
import {
  formatEventDateTime,
  formatPrice,
} from "../../utils/eventFormat";

export default function CancelBookingDialog({
  booking,
  cancelling,
  error,
  onClose,
  onConfirm,
}) {
  useEffect(() => {
    if (!booking) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !cancelling) {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [booking, cancelling, onClose]);

  if (!booking) {
    return null;
  }

  const event = booking.event || {};

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-ink-950/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="presentation"
      onClick={() => {
        if (!cancelling) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cancel-booking-title"
        className="w-full max-w-md rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl sm:p-8"
        onClick={(event_) => event_.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
            <TriangleAlert className="h-6 w-6" />
          </span>
          <button
            type="button"
            onClick={onClose}
            disabled={cancelling}
            aria-label="Close dialog"
            className="flex h-9 w-9 items-center justify-center rounded-full text-ink-400 transition-colors hover:bg-ink-100 hover:text-ink-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <h2
          id="cancel-booking-title"
          className="mt-5 font-display text-xl font-bold text-ink-900"
        >
          Cancel this booking?
        </h2>

        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-ink-500">Event</dt>
            <dd className="text-right font-semibold text-ink-900">
              {event.name || "Your event"}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-ink-500">When</dt>
            <dd className="text-right font-semibold text-ink-900">
              {formatEventDateTime(event.dateTime)}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-ink-500">Tickets</dt>
            <dd className="text-right font-semibold text-ink-900">
              {booking.tickets} · {formatPrice(booking.totalPrice)}
            </dd>
          </div>
        </dl>

        <p className="mt-5 flex items-start gap-2.5 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <CircleAlert className="mt-0.5 h-4.5 w-4.5 shrink-0" />
          Cancelling releases your {booking.tickets}{" "}
          {booking.tickets === 1 ? "ticket" : "tickets"} back to the
          event&apos;s available seats. The booking stays in your history as
          cancelled. This can&apos;t be undone.
        </p>

        {error && (
          <div className="mt-4">
            <FormAlert variant="error">{error}</FormAlert>
          </div>
        )}

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={cancelling}
            className="inline-flex h-11 items-center justify-center rounded-full border border-ink-200 bg-white px-5 text-sm font-semibold text-ink-700 transition-colors hover:border-ink-300 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Keep my booking
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={cancelling}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-red-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {cancelling ? (
              <>
                <Loader2 className="h-4.5 w-4.5 animate-spin" />
                Cancelling…
              </>
            ) : (
              "Yes, cancel booking"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
