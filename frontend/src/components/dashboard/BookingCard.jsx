import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  CircleCheck,
  CircleX,
  Clock,
  MapPin,
  Ticket,
} from "lucide-react";

import {
  formatEventDateTime,
  formatPrice,
  getCategoryPresentation,
  isEventPast,
} from "../../utils/eventFormat";

export default function BookingCard({ booking, onCancelRequest, cancelling }) {
  const event = booking.event || {};
  const { icon: CategoryIcon, badge } = getCategoryPresentation(event.category);
  const confirmed = booking.status === "confirmed";
  const past = event.dateTime ? isEventPast(event.dateTime) : false;

  return (
    <article className="rounded-3xl border border-ink-200/80 bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <CategoryIcon className="h-5.5 w-5.5" />
          </span>
          <div>
            {event.id ? (
              <Link
                to={`/events/${event.id}`}
                className="font-display text-lg leading-snug font-bold text-ink-900 hover:text-brand-700"
              >
                {event.name || "Your event"}
              </Link>
            ) : (
              <h3 className="font-display text-lg leading-snug font-bold text-ink-900">
                {event.name || "Your event"}
              </h3>
            )}
            <p className="mt-0.5 text-xs text-ink-400">
              Booking #{booking.id}
              {event.category && (
                <span className={`ml-2 rounded-full px-2 py-0.5 font-semibold capitalize ${badge}`}>
                  {event.category}
                </span>
              )}
            </p>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
            confirmed
              ? "bg-emerald-100 text-emerald-700"
              : "bg-ink-100 text-ink-600"
          }`}
        >
          {confirmed ? (
            <CircleCheck className="h-3.5 w-3.5" />
          ) : (
            <CircleX className="h-3.5 w-3.5" />
          )}
          {confirmed ? "Confirmed" : "Cancelled"}
        </span>
      </div>

      <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
        <div className="flex items-center gap-2 text-ink-600">
          <CalendarDays className="h-4 w-4 shrink-0 text-brand-500" />
          {formatEventDateTime(event.dateTime)}
        </div>
        <div className="flex items-center gap-2 text-ink-600">
          <MapPin className="h-4 w-4 shrink-0 text-brand-500" />
          {event.venue || "—"}
        </div>
        <div className="flex items-center gap-2 text-ink-600">
          <Ticket className="h-4 w-4 shrink-0 text-brand-500" />
          {booking.tickets} {booking.tickets === 1 ? "ticket" : "tickets"} ·{" "}
          {formatPrice(booking.totalPrice)}
        </div>
        <div className="flex items-center gap-2 text-ink-600">
          <Clock className="h-4 w-4 shrink-0 text-brand-500" />
          Booked {formatEventDateTime(booking.bookedAt)}
        </div>
      </dl>

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-ink-100 pt-4">
        <p className="text-xs text-ink-400">
          {confirmed
            ? past
              ? "Event has already started"
              : "Seats are held for this event"
            : "Kept in your history for reference"}
        </p>

        {confirmed &&
          (past ? (
            <span className="text-sm font-medium text-ink-400">
              Cancellation closed
            </span>
          ) : (
            <button
              type="button"
              onClick={() => onCancelRequest?.(booking)}
              disabled={cancelling}
              className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-600 transition-colors hover:bg-red-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              Cancel booking
              <ArrowRight className="h-4 w-4" />
            </button>
          ))}
      </div>
    </article>
  );
}
