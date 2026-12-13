import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  CircleAlert,
  MapPin,
  Minus,
  Plus,
  SearchX,
  Ticket,
} from "lucide-react";

import { getEventById } from "../../api/events";
import FormAlert from "../../components/auth/FormAlert";
import { getApiErrorMessage } from "../../utils/apiError";
import {
  formatEventDateTime,
  formatPrice,
  isEventPast,
} from "../../utils/eventFormat";

/**
 * Booking step preparation only: shows the event summary and a quantity
 * selector. The booking API call lands in the next stage — the confirm
 * button stays disabled and no request is sent from here yet.
 */
export default function BookTicketsPage() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");
  const [quantity, setQuantity] = useState(1);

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

  const seats = Number(event.availableSeats);
  const soldOut = seats <= 0;
  const past = isEventPast(event.dateTime);
  const unavailable = soldOut || past;
  const safeQuantity = Math.min(Math.max(quantity, 1), Math.max(seats, 1));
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
                  disabled={safeQuantity <= 1}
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
                  disabled={safeQuantity >= seats}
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

        <button
          type="button"
          disabled
          className="mt-6 inline-flex h-12 w-full cursor-not-allowed items-center justify-center gap-2 rounded-full bg-ink-200 text-sm font-semibold text-ink-400"
        >
          <Ticket className="h-4.5 w-4.5" />
          Confirm booking — coming in the next stage
        </button>
        <p className="mt-3 text-center text-xs text-ink-400">
          Ticket quantity is ready; payment and confirmation arrive with the
          booking feature.
        </p>
      </div>
    </section>
  );
}
