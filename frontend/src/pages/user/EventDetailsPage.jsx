import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  CircleAlert,
  Hash,
  MapPin,
  RotateCcw,
  SearchX,
  Ticket,
} from "lucide-react";

import { getEventById } from "../../api/events";
import FormAlert from "../../components/auth/FormAlert";
import { useAuth } from "../../hooks/useAuth";
import { getApiErrorMessage } from "../../utils/apiError";
import {
  formatEventDateTime,
  formatPrice,
  getCategoryPresentation,
  isEventPast,
} from "../../utils/eventFormat";

function DetailSkeleton() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8" aria-hidden="true">
      <div className="h-9 w-40 animate-pulse rounded-full bg-ink-100" />
      <div className="mt-8 h-44 animate-pulse rounded-3xl bg-ink-100" />
      <div className="mt-8 space-y-3">
        <div className="h-9 w-2/3 animate-pulse rounded-lg bg-ink-100" />
        <div className="h-5 w-1/2 animate-pulse rounded-lg bg-ink-100" />
        <div className="h-5 w-1/3 animate-pulse rounded-lg bg-ink-100" />
      </div>
    </div>
  );
}

export default function EventDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, isLoading: authLoading } = useAuth();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");
  const [retryNonce, setRetryNonce] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    setLoading(true);
    setNotFound(false);
    setError("");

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
  }, [id, retryNonce]);

  const backLink = (
    <Link
      to="/events"
      className="inline-flex items-center gap-2 rounded-full border border-ink-200 bg-white px-4 py-2.5 text-sm font-semibold text-ink-700 transition-colors hover:border-brand-300 hover:text-brand-700"
    >
      <ArrowLeft className="h-4 w-4" />
      Back to events
    </Link>
  );

  if (loading) {
    return <DetailSkeleton />;
  }

  if (notFound) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
        <SearchX className="mx-auto h-12 w-12 text-ink-300" />
        <h1 className="mt-5 font-display text-3xl font-bold text-ink-900">
          Event not found
        </h1>
        <p className="mt-3 text-sm text-ink-500 sm:text-base">
          This event may have been removed, or the link is incorrect.
        </p>
        <div className="mt-8">{backLink}</div>
      </section>
    );
  }

  if (error || !event) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <FormAlert variant="error">
          {error || "We couldn't load this event. Please try again."}
        </FormAlert>
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setRetryNonce((n) => n + 1)}
            className="inline-flex items-center gap-2 rounded-full bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
          >
            <RotateCcw className="h-4 w-4" />
            Try again
          </button>
          {backLink}
        </div>
      </section>
    );
  }

  const { icon: CategoryIcon, gradient, badge } = getCategoryPresentation(
    event.category,
  );
  const seats = Number(event.availableSeats);
  const soldOut = seats <= 0;
  const past = isEventPast(event.dateTime);
  const bookingDisabled = soldOut || past;

  const handleBookTickets = () => {
    if (bookingDisabled) return;

    if (!isAuthenticated) {
      // Preserve the intended destination through login (see LoginPage).
      navigate("/login", { state: { from: `/events/${event.id}` } });
      return;
    }

    navigate(`/events/${event.id}/book`);
  };

  const details = [
    { icon: CalendarDays, label: "Date & time", value: formatEventDateTime(event.dateTime) },
    { icon: MapPin, label: "Venue", value: event.venue },
    { icon: Hash, label: "Event code", value: event.eventCode },
    {
      icon: Ticket,
      label: "Price per ticket",
      value: formatPrice(event.ticketPrice),
    },
  ];

  return (
    <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      {backLink}

      <div
        className={`relative mt-8 flex h-44 items-center justify-center overflow-hidden rounded-3xl bg-gradient-to-br ${gradient} sm:h-56`}
        aria-hidden="true"
      >
        <CategoryIcon className="h-20 w-20 text-white/90 sm:h-24 sm:w-24" />
        <span
          className={`absolute top-5 left-5 rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${badge}`}
        >
          {event.category}
        </span>
        {soldOut && (
          <span className="absolute top-5 right-5 rounded-full bg-red-600 px-3 py-1.5 text-xs font-semibold text-white">
            Sold out
          </span>
        )}
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_340px]">
        <div>
          <h1 className="font-display text-3xl font-bold text-ink-900 sm:text-4xl">
            {event.name}
          </h1>

          <dl className="mt-8 grid gap-4 sm:grid-cols-2">
            {details.map(({ icon: Icon, label, value }) => (
              <div
                key={label}
                className="rounded-2xl border border-ink-200/80 bg-white p-5 shadow-sm"
              >
                <dt className="flex items-center gap-2 text-xs font-semibold tracking-wide text-ink-400 uppercase">
                  <Icon className="h-4 w-4 text-brand-600" />
                  {label}
                </dt>
                <dd className="mt-2 font-display text-base font-semibold text-ink-900">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <aside className="h-fit rounded-3xl border border-ink-200/80 bg-white p-6 shadow-sm lg:sticky lg:top-24">
          <p className="text-xs font-semibold tracking-wide text-ink-400 uppercase">
            Availability
          </p>
          <p
            className={`mt-2 font-display text-xl font-bold ${
              soldOut ? "text-red-600" : "text-ink-900"
            }`}
          >
            {soldOut ? "Sold out" : `${seats} seats left`}
          </p>

          {soldOut ? (
            <p className="mt-3 flex items-start gap-2 text-sm text-red-600">
              <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
              This event is sold out — booking is closed.
            </p>
          ) : past ? (
            <p className="mt-3 flex items-start gap-2 text-sm text-ink-500">
              <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" />
              This event has already started and can no longer be booked.
            </p>
          ) : (
            <p className="mt-3 text-sm text-ink-500">
              Seats are held for you once booking is confirmed.
            </p>
          )}

          <button
            type="button"
            onClick={handleBookTickets}
            disabled={bookingDisabled || authLoading}
            className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand-600 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-ink-200 disabled:text-ink-400 disabled:shadow-none"
          >
            <Ticket className="h-4.5 w-4.5" />
            {soldOut ? "Sold Out" : past ? "Booking Closed" : "Book Tickets"}
          </button>

          <p className="mt-4 text-center text-xs text-ink-400">
            {isAuthenticated
              ? "You'll choose your ticket quantity next."
              : "You'll be asked to log in before booking."}
          </p>
        </aside>
      </div>
    </section>
  );
}
