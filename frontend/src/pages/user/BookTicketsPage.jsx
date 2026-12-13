import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  CircleAlert,
  Loader2,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  SearchX,
  Ticket,
} from "lucide-react";

import { getEventById } from "../../api/events";
import { bookTickets as createBooking } from "../../api/bookings";
import FormAlert from "../../components/auth/FormAlert";
import { getApiErrorMessage } from "../../utils/apiError";
import {
  formatEventDateTime,
  formatPrice,
  isEventPast,
} from "../../utils/eventFormat";

/**
 * Ticket booking checkout. Submitting posts to POST /api/events/:id/book
 * (JWT attached by the Axios interceptor) and navigates to the confirmation
 * page with the backend-created booking. There is no payment step: the
 * backend confirms the booking and deducts seats atomically.
 */
export default function BookTicketsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitFailedWithoutResponse, setSubmitFailedWithoutResponse] =
    useState(false);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    setLoading(true);
    getEventById(id, { signal: controller.signal })
      .then((result) => {
        if (!cancelled) setEvent(result);
      })
      .catch((fetchError) => {
        if (cancelled || fetchError.code === "ERR_CANCELED") return;
        if (fetchError.response?.status === 404) {
          setNotFound(true);
        } else {
          setError(
            getApiErrorMessage(
              fetchError,
              "We couldn't load this event. Please try again.",
            ),
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [id]);

  const seats = event ? Number(event.availableSeats) : 0;
  const safeQuantity = Math.min(
    Math.max(quantity, 1),
    Math.max(seats, 1),
  );

  const refreshEvent = () => {
    getEventById(id)
      .then((freshEvent) => setEvent(freshEvent))
      .catch(() => {
        // Keep showing the last known event; the submit error is primary.
      });
  };

  const handleConfirm = async () => {
    if (submitting || !event) return;

    setSubmitting(true);
    setSubmitError("");
    setSubmitFailedWithoutResponse(false);

    try {
      const booking = await createBooking(event.id, safeQuantity);
      navigate(`/booking/success/${booking.id}`, {
        replace: true,
        state: { booking },
      });
    } catch (submitError_) {
      // 401 (expired/invalid token) is handled globally by the Axios
      // interceptor + ProtectedRoute redirect; don't flash an inline error.
      if (submitError_.response?.status === 401) {
        return;
      }

      setSubmitError(
        getApiErrorMessage(
          submitError_,
          "Booking failed. Please try again.",
        ),
      );
      setSubmitFailedWithoutResponse(!submitError_.response);

      // Seat-state errors (sold out / insufficient / past): refresh from
      // the backend so availability shown here is the source of truth.
      if (submitError_.response?.status === 400) {
        refreshEvent();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const backToEvent = (
    <Link
      to={`/events/${id}`}
      className="inline-flex items-center gap-2 rounded-full border border-ink-200 bg-white px-4 py-2.5 text-sm font-semibold text-ink-700 transition-colors hover:border-brand-300 hover:text-brand-700"
    >
      <ArrowLeft className="h-4 w-4" />
      Back to event
    </Link>
  );

  if (loading) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-16 sm:px-6" aria-hidden="true">
        <div className="h-9 w-36 animate-pulse rounded-full bg-ink-100" />
        <div className="mt-8 h-64 animate-pulse rounded-3xl bg-ink-100" />
      </section>
    );
  }

  if (notFound) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6">
        <SearchX className="mx-auto h-12 w-12 text-ink-300" />
        <h1 className="mt-5 font-display text-3xl font-bold text-ink-900">
          Event not found
        </h1>
        <p className="mt-3 text-sm text-ink-500">
          This event may have been removed. Browse what&apos;s on instead.
        </p>
        <div className="mt-8">
          <Link
            to="/events"
            className="inline-flex items-center gap-2 rounded-full border border-ink-200 bg-white px-4 py-2.5 text-sm font-semibold text-ink-700 transition-colors hover:border-brand-300 hover:text-brand-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to events
          </Link>
        </div>
      </section>
    );
  }

  if (error || !event) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <FormAlert variant="error">
          {error || "We couldn't load this event. Please try again."}
        </FormAlert>
        <div className="mt-6">{backToEvent}</div>
      </section>
    );
  }

  const soldOut = seats <= 0;
  const past = isEventPast(event.dateTime);
  const unavailable = soldOut || past;
  const total = Number(event.ticketPrice) * safeQuantity;

  return (
    <section className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      {backToEvent}

      <h1 className="mt-8 font-display text-3xl font-bold text-ink-900">
        Book tickets
      </h1>

      <div className="mt-6 rounded-3xl border border-ink-200/80 bg-white p-6 shadow-sm">
        <h2 className="font-display text-xl font-bold text-ink-900">{event.name}</h2>
        <ul className="mt-3 space-y-1.5 text-sm text-ink-500">
          <li className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-brand-500" />
            {formatEventDateTime(event.dateTime)}
          </li>
          <li className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-brand-500" />
            {event.venue}
          </li>
        </ul>

        {unavailable ? (
          <p className="mt-5 flex items-start gap-2 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-600">
            <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
            {soldOut
              ? "This event is sold out, so booking is closed."
              : "This event has already started and can no longer be booked."}
          </p>
        ) : (
          <>
            <div className="mt-6 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-ink-900">Tickets</p>
                <p className="mt-0.5 text-xs text-ink-400">
                  {seats} available · {formatPrice(event.ticketPrice)} each
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={safeQuantity <= 1 || submitting}
                  aria-label="Decrease ticket quantity"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-ink-200 text-ink-700 transition-colors hover:border-brand-300 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-8 text-center font-display text-lg font-bold text-ink-900" aria-live="polite">
                  {safeQuantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(seats, q + 1))}
                  disabled={safeQuantity >= seats || submitting}
                  aria-label="Increase ticket quantity"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-ink-200 text-ink-700 transition-colors hover:border-brand-300 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <dl className="mt-6 space-y-2 border-t border-ink-100 pt-4 text-sm">
              <div className="flex justify-between text-ink-500">
                <dt>
                  {safeQuantity} × {formatPrice(event.ticketPrice)}
                </dt>
                <dd>{formatPrice(total)}</dd>
              </div>
              <div className="flex justify-between font-display text-base font-bold text-ink-900">
                <dt>Total</dt>
                <dd>{formatPrice(total)}</dd>
              </div>
            </dl>
          </>
        )}

        {submitError && (
          <div className="mt-6">
            <FormAlert variant="error">{submitError}</FormAlert>
            {submitFailedWithoutResponse && (
              <button
                type="button"
                onClick={handleConfirm}
                disabled={submitting}
                className="mt-3 inline-flex items-center gap-2 rounded-full border border-ink-200 bg-white px-4 py-2 text-sm font-semibold text-ink-700 transition-colors hover:border-brand-300 hover:text-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <RotateCcw className="h-4 w-4" />
                Retry booking
              </button>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={handleConfirm}
          disabled={unavailable || submitting}
          className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand-600 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-ink-200 disabled:text-ink-400 disabled:shadow-none"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4.5 w-4.5 animate-spin" />
              Confirming your booking…
            </>
          ) : (
            <>
              <Ticket className="h-4.5 w-4.5" />
              {soldOut ? "Sold Out" : past ? "Booking Closed" : "Confirm Booking"}
            </>
          )}
        </button>
        <p className="mt-3 text-center text-xs text-ink-400">
          No payment is taken — confirming instantly reserves your seats.
        </p>
      </div>
    </section>
  );
}
