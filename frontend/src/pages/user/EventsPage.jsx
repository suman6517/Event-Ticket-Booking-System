import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  CalendarDays,
  CircleAlert,
  RotateCcw,
  Search,
  SlidersHorizontal,
  TicketX,
} from "lucide-react";

import EventCard from "../../components/events/EventCard";
import EventCardSkeleton from "../../components/events/EventCardSkeleton";
import FormAlert from "../../components/auth/FormAlert";
import { hasActiveFilters, listEvents, searchEvents } from "../../api/events";
import { getApiErrorMessage } from "../../utils/apiError";

const CATEGORIES = ["concert", "conference", "sports", "theatre"];
const FILTER_KEYS = [
  "name",
  "venue",
  "category",
  "startDate",
  "endDate",
  "minPrice",
  "maxPrice",
];

const inputClass =
  "h-11 w-full rounded-xl border border-ink-200 bg-white px-3.5 text-sm text-ink-900 placeholder:text-ink-400 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100";

const labelClass = "mb-1.5 block text-xs font-semibold tracking-wide text-ink-600 uppercase";

/** Date input (YYYY-MM-DD in the URL) → API ISO bound, inclusive both ends. */
const toApiStartDate = (value) => (value ? `${value}T00:00:00.000Z` : undefined);
const toApiEndDate = (value) => (value ? `${value}T23:59:59.999Z` : undefined);

export default function EventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryNonce, setRetryNonce] = useState(0);

  const filters = useMemo(() => {
    const current = {};
    for (const key of FILTER_KEYS) {
      const value = searchParams.get(key);
      if (value) current[key] = value;
    }
    return current;
  }, [searchParams]);

  const hasFilters = hasActiveFilters(filters);

  const rangeError = useMemo(() => {
    if (filters.startDate && filters.endDate && filters.startDate > filters.endDate) {
      return "Start date must be on or before the end date.";
    }
    if (
      filters.minPrice &&
      filters.maxPrice &&
      Number(filters.minPrice) > Number(filters.maxPrice)
    ) {
      return "Minimum price cannot be greater than maximum price.";
    }
    return "";
  }, [filters]);

  const setFilter = (key, value) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) {
          next.set(key, value);
        } else {
          next.delete(key);
        }
        return next;
      },
      { replace: true },
    );
  };

  const clearFilters = () => {
    setSearchParams({}, { replace: true });
  };

  useEffect(() => {
    if (rangeError) {
      setError(rangeError);
      setLoading(false);
      return undefined;
    }

    let cancelled = false;
    const controller = new AbortController();

    // Debounce: typing updates the URL immediately, but the request waits
    // briefly so we don't fire one per keystroke.
    const timer = setTimeout(() => {
      setLoading(true);
      setError("");

      const request = hasFilters
        ? searchEvents(
            {
              name: filters.name,
              venue: filters.venue,
              category: filters.category,
              startDate: toApiStartDate(filters.startDate),
              endDate: toApiEndDate(filters.endDate),
              minPrice: filters.minPrice
                ? Number(filters.minPrice)
                : undefined,
              maxPrice: filters.maxPrice
                ? Number(filters.maxPrice)
                : undefined,
            },
            { signal: controller.signal },
          )
        : listEvents({ signal: controller.signal });

      request
        .then((results) => {
          if (cancelled) return;
          setEvents(results);
        })
        .catch((fetchError) => {
          if (cancelled || fetchError.code === "ERR_CANCELED") return;
          setEvents([]);
          setError(
            getApiErrorMessage(
              fetchError,
              "We couldn't load events right now. Please try again.",
            ),
          );
        })
        .finally(() => {
          if (!cancelled) {
            setLoading(false);
          }
        });
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, [filters, hasFilters, rangeError, retryNonce]);

  const showSkeletons = loading && events.length === 0 && !error;

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-ink-900 sm:text-4xl">
            Discover events
          </h1>
          <p className="mt-2 text-sm text-ink-500 sm:text-base">
            {loading && events.length === 0
              ? "Finding events for you…"
              : `${events.length} upcoming ${events.length === 1 ? "event" : "events"}`}
          </p>
        </div>
        {hasFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-2 rounded-full border border-ink-200 bg-white px-4 py-2.5 text-sm font-semibold text-ink-700 transition-colors hover:border-brand-300 hover:text-brand-700"
          >
            <RotateCcw className="h-4 w-4" />
            Clear filters
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="mt-8 rounded-3xl border border-ink-200/80 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-ink-900">
          <SlidersHorizontal className="h-4 w-4 text-brand-600" />
          Search &amp; filter
        </h2>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="relative block">
            <span className={labelClass}>Event name</span>
            <Search className="pointer-events-none absolute bottom-3 left-3.5 h-4.5 w-4.5 text-ink-400" />
            <input
              type="search"
              placeholder="e.g. Java Summit"
              value={filters.name || ""}
              onChange={(e) => setFilter("name", e.target.value)}
              className={`${inputClass} pl-10`}
            />
          </label>

          <label className="relative block">
            <span className={labelClass}>Venue</span>
            <Search className="pointer-events-none absolute bottom-3 left-3.5 h-4.5 w-4.5 text-ink-400" />
            <input
              type="search"
              placeholder="e.g. Kathmandu"
              value={filters.venue || ""}
              onChange={(e) => setFilter("venue", e.target.value)}
              className={`${inputClass} pl-10`}
            />
          </label>

          <label className="block">
            <span className={labelClass}>Category</span>
            <select
              value={filters.category || ""}
              onChange={(e) => setFilter("category", e.target.value)}
              className={`${inputClass} capitalize`}
            >
              <option value="">All categories</option>
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className={labelClass}>Min price</span>
              <input
                type="number"
                min="0"
                inputMode="decimal"
                placeholder="0"
                value={filters.minPrice || ""}
                onChange={(e) => setFilter("minPrice", e.target.value)}
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className={labelClass}>Max price</span>
              <input
                type="number"
                min="0"
                inputMode="decimal"
                placeholder="Any"
                value={filters.maxPrice || ""}
                onChange={(e) => setFilter("maxPrice", e.target.value)}
                className={inputClass}
              />
            </label>
          </div>

          <label className="block">
            <span className={labelClass}>From date</span>
            <input
              type="date"
              value={filters.startDate || ""}
              onChange={(e) => setFilter("startDate", e.target.value)}
              className={inputClass}
            />
          </label>

          <label className="block">
            <span className={labelClass}>To date</span>
            <input
              type="date"
              value={filters.endDate || ""}
              onChange={(e) => setFilter("endDate", e.target.value)}
              className={inputClass}
            />
          </label>
        </div>

        <p className="mt-4 flex items-start gap-2 text-xs text-ink-400">
          <CalendarDays className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Date ranges include the whole end day. Prices are in Rs. per ticket.
        </p>
      </div>

      {/* Results */}
      <div className="mt-10" aria-busy={loading}>
        {rangeError ? (
          <FormAlert variant="error">{rangeError}</FormAlert>
        ) : error ? (
          <div className="mx-auto max-w-lg rounded-3xl border border-ink-200/80 bg-white p-10 text-center shadow-sm">
            <CircleAlert className="mx-auto h-10 w-10 text-red-500" />
            <h2 className="mt-4 font-display text-xl font-bold text-ink-900">
              Something went wrong
            </h2>
            <p className="mt-2 text-sm text-ink-500">{error}</p>
            <button
              type="button"
              onClick={() => setRetryNonce((n) => n + 1)}
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
            >
              <RotateCcw className="h-4 w-4" />
              Try again
            </button>
          </div>
        ) : showSkeletons ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <EventCardSkeleton key={index} />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="mx-auto max-w-lg rounded-3xl border border-dashed border-ink-200 bg-white/60 p-10 text-center">
            <TicketX className="mx-auto h-10 w-10 text-ink-300" />
            <h2 className="mt-4 font-display text-xl font-bold text-ink-900">
              {hasFilters ? "No events match your filters" : "No events yet"}
            </h2>
            <p className="mt-2 text-sm text-ink-500">
              {hasFilters
                ? "Try broadening your dates or price range — or clear the filters to see everything."
                : "New events are added regularly. Check back soon, or explore the homepage categories."}
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-ink-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-600"
              >
                <RotateCcw className="h-4 w-4" />
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div
            className={`grid gap-6 sm:grid-cols-2 lg:grid-cols-3 ${
              loading ? "opacity-60 transition-opacity" : ""
            }`}
          >
            {events.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
