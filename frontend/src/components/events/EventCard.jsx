import { Link } from "react-router-dom";
import { ArrowRight, CalendarDays, MapPin } from "lucide-react";

import {
  formatEventDateTime,
  formatPrice,
  getCategoryPresentation,
  isEventPast,
} from "../../utils/eventFormat";

export default function EventCard({ event }) {
  const { icon: CategoryIcon, gradient, badge } = getCategoryPresentation(
    event.category,
  );
  const seats = Number(event.availableSeats);
  const soldOut = seats <= 0;
  const past = isEventPast(event.dateTime);

  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl border border-ink-200/80 bg-white shadow-sm transition-all hover:-translate-y-1 hover:border-brand-200 hover:shadow-lg">
      <div
        className={`relative flex h-36 items-center justify-center bg-gradient-to-br ${gradient}`}
        aria-hidden="true"
      >
        <CategoryIcon className="h-14 w-14 text-white/90 transition-transform duration-300 group-hover:scale-110" />
        <span
          className={`absolute top-4 left-4 rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${badge}`}
        >
          {event.category}
        </span>
        {soldOut && (
          <span className="absolute top-4 right-4 rounded-full bg-red-600 px-2.5 py-1 text-xs font-semibold text-white">
            Sold out
          </span>
        )}
        {!soldOut && past && (
          <span className="absolute top-4 right-4 rounded-full bg-ink-900/80 px-2.5 py-1 text-xs font-semibold text-white">
            Ended
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-6">
        <h3 className="font-display text-lg leading-snug font-bold text-ink-900">
          {event.name}
        </h3>

        <ul className="mt-3 space-y-1.5 text-sm text-ink-500">
          <li className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 shrink-0 text-brand-500" />
            {formatEventDateTime(event.dateTime)}
          </li>
          <li className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-brand-500" />
            {event.venue}
          </li>
        </ul>

        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          <div>
            <p className="font-display text-lg font-bold text-ink-900">
              {formatPrice(event.ticketPrice)}
              <span className="ml-1 text-xs font-medium text-ink-400">/ ticket</span>
            </p>
            <p
              className={`mt-0.5 text-xs font-medium ${
                soldOut ? "text-red-600" : seats <= 10 ? "text-amber-600" : "text-ink-400"
              }`}
            >
              {soldOut ? "No seats left" : `${seats} seats left`}
            </p>
          </div>

          <Link
            to={`/events/${event.id}`}
            className="inline-flex items-center gap-1.5 rounded-full bg-ink-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-600"
            aria-label={`View details for ${event.name}`}
          >
            View Details
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}
