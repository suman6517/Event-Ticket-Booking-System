import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  CircleAlert,
  CircleCheck,
  MapPin,
  RotateCcw,
  SearchX,
  Ticket,
} from "lucide-react";

import { listMyBookings } from "../../api/bookings";
import FormAlert from "../../components/auth/FormAlert";
import { getApiErrorMessage } from "../../utils/apiError";
import {
  formatEventDateTime,
  formatPrice,
} from "../../utils/eventFormat";

/**
 * Booking confirmation. The booking arrives via router state from the
 * booking flow; on refresh/direct visit it is re-fetched from
 * GET /bookings/me and matched by id (there is no single-booking endpoint).
 * Only public booking/event fields from the backend are displayed.
 */
export default function BookingSuccessPage() {
  const { bookingId } = useParams();
  const location = useLocation();

  const bookingFromState =
    location.state?.booking &&
    String(location.state.booking.id) === String(bookingId)
      ? location.state.booking
      : null;

  const [booking, setBooking] = useState(bookingFromState);
  const [loading, setLoading] = useState(!bookingFromState);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");
  const [retryNonce, setRetryNonce] = useState(0);

  useEffect(() => {
    if (bookingFromState) {
      setBooking(bookingFromState);
      setLoading(false);
      return undefined;
    }

    let cancelled = false;
    const controller = new AbortController();

    setLoading(true);
    setNotFound(false);
    setError("");

    listMyBookings({ signal: controller.signal })
      .then((bookings) => {
        if (cancelled) return;
        const match = bookings.find(
          (entry) => String(entry.id) === String(bookingId),
        );
        if (match) {
          setBooking(match);
        } else {
          setNotFound(true);
        }
      })
      .catch((fetchError) => {
        if (cancelled || fetchError.code === "ERR_CANCELED") return;
        if (fetchError.response?.status === 401) return; // interceptor redirects
        setError(
          getApiErrorMessage(
            fetchError,
            "We couldn't load your booking. Please try again.",
          ),
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [bookingId, bookingFromState, retryNonce]);

  if (loading) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-16 sm:px-6" aria-hidden="true">
        <div className="mx-auto h-20 w-20 animate-pulse rounded-full bg-ink-100" />
        <div className="mx-auto mt-8 h-72 max-w-md animate-pulse rounded-3xl bg-ink-100" />
      </section>
    );
  }

  if (notFound) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6">
        <SearchX className="mx-auto h-12 w-12 text-ink-300" />
        <h1 className="mt-5 font-display text-3xl font-bold text-ink-900">
          Booking not found
        </h1>
        <p className="mt-3 text-sm text-ink-500">
          We couldn&apos;t find booking #{bookingId} in your account.
        </p>
        <Link
          to="/events"
          className="mt-8 inline-flex items-center gap-2 rounded-full bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
        >
          Back to events
          <ArrowRight className="h-4 w-4" />
        </Link>
      </section>
    );
  }

  if (error || !booking) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <FormAlert variant="error">
          {error || "We couldn't load your booking. Please try again."}
        </FormAlert>
        <button
          type="button"
          onClick={() => setRetryNonce((n) => n + 1)}
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
        >
          <RotateCcw className="h-4 w-4" />
          Try again
        </button>
      </section>
    );
  }

  const event = booking.event || {};
  const statusLabel =
    booking.status === "confirmed" ? "Confirmed" : "Cancelled";

  const rows = [
    ["Event", event.name || "—"],
    ["Venue", event.venue || "—"],
    ["Event date", formatEventDateTime(event.dateTime)],
    ["Booking ID", `#${booking.id}`],
    ["Tickets", `${booking.tickets} × ${formatPrice(event.ticketPrice)}`],
    ["Booked on", formatEventDateTime(booking.bookedAt)],
  ];

  return (
    <section className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
      <div className="text-center">
        <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100">
          <CircleCheck className="h-11 w-11 text-emerald-600" />
        </span>
        <h1 className="mt-6 font-display text-3xl font-bold text-ink-900 sm:text-4xl">
          Booking confirmed!
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm text-ink-500 sm:text-base">
          Your seats are reserved. No payment was processed — keep your
          booking ID safe for entry.
        </p>
      </div>

      <div className="mt-10 rounded-3xl border border-ink-200/80 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold tracking-wide text-ink-400 uppercase">
              Booking #{booking.id}
            </p>
            <h2 className="mt-1 font-display text-xl font-bold text-ink-900">
              {event.name || "Your event"}
            </h2>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
              booking.status === "confirmed"
                ? "bg-emerald-100 text-emerald-700"
                : "bg-ink-100 text-ink-600"
            }`}
          >
            <CircleCheck className="h-3.5 w-3.5" />
            {statusLabel}
          </span>
        </div>

        <dl className="mt-6 divide-y divide-ink-100">
          {rows.map(([label, value]) => (
            <div
              key={label}
              className="flex items-center justify-between gap-4 py-3 text-sm"
            >
              <dt className="text-ink-500">{label}</dt>
              <dd className="text-right font-semibold text-ink-900">{value}</dd>
            </div>
          ))}
          <div className="flex items-center justify-between gap-4 py-3">
            <dt className="font-display text-base font-bold text-ink-900">
              Total
            </dt>
            <dd className="font-display text-base font-bold text-ink-900">
              {formatPrice(booking.totalPrice)}
            </dd>
          </div>
        </dl>

        {event.venue && (
          <p className="mt-4 flex items-center gap-2 text-sm text-ink-500">
            <MapPin className="h-4 w-4 shrink-0 text-brand-500" />
            {event.venue}
            {event.dateTime && (
              <>
                <span aria-hidden="true">·</span>
                <CalendarDays className="h-4 w-4 shrink-0 text-brand-500" />
                {formatEventDateTime(event.dateTime)}
              </>
            )}
          </p>
        )}

        {typeof event.availableSeats === "number" && (
          <p className="mt-2 flex items-center gap-2 text-sm text-ink-500">
            <Ticket className="h-4 w-4 shrink-0 text-brand-500" />
            {event.availableSeats} seats remaining for this event
          </p>
        )}

        <p className="mt-5 flex items-start gap-2 rounded-2xl bg-ink-50 px-4 py-3 text-xs text-ink-500">
          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
          This confirmation is generated from your booking record. No payment
          was taken by Tixora.
        </p>
      </div>

      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <Link
          to="/dashboard"
          className="inline-flex items-center justify-center gap-2 rounded-full bg-ink-900 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-600"
        >
          <Ticket className="h-4 w-4" />
          View My Bookings
        </Link>
        <Link
          to="/events"
          className="inline-flex items-center justify-center gap-2 rounded-full border border-ink-200 bg-white px-6 py-3 text-sm font-semibold text-ink-700 transition-colors hover:border-brand-300 hover:text-brand-700"
        >
          Discover more events
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}
