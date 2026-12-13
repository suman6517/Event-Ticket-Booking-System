import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Armchair,
  CalendarPlus,
  CircleAlert,
  CircleCheck,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  TicketX,
  Trash2,
  X,
} from "lucide-react";

import {
  addSeatsToEvent,
  createEvent,
  deleteEvent,
  listEvents,
  searchEvents,
  updateEvent,
  hasActiveFilters,
} from "../../api/events";
import AdminStats from "../../components/admin/AdminStats";
import AddSeatsDialog from "../../components/admin/AddSeatsDialog";
import DeleteEventDialog from "../../components/admin/DeleteEventDialog";
import EventFormDialog from "../../components/admin/EventFormDialog";
import { getApiErrorMessage } from "../../utils/apiError";
import {
  formatEventDateTime,
  formatPrice,
  getCategoryPresentation,
} from "../../utils/eventFormat";

function TableSkeleton() {
  return (
    <div className="space-y-3" aria-hidden="true">
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className="flex items-center gap-4 rounded-2xl border border-ink-200/80 bg-white p-5"
        >
          <div className="h-11 w-11 shrink-0 animate-pulse rounded-xl bg-ink-100" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-1/2 animate-pulse rounded-lg bg-ink-100" />
            <div className="h-4 w-1/3 animate-pulse rounded-lg bg-ink-100" />
          </div>
          <div className="hidden h-9 w-44 animate-pulse rounded-full bg-ink-100 sm:block" />
        </div>
      ))}
    </div>
  );
}

export default function AdminDashboardPage() {
  const [allEvents, setAllEvents] = useState([]);
  const [displayedEvents, setDisplayedEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryNonce, setRetryNonce] = useState(0);

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [addSeatsTarget, setAddSeatsTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [successNotice, setSuccessNotice] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchInput.trim()), 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadData = useCallback(
    async ({ signal } = {}) => {
      const term = debouncedSearch;
      const all = await listEvents({ signal });
      setAllEvents(all);

      if (term) {
        setDisplayedEvents(await searchEvents({ name: term }, { signal }));
      } else {
        setDisplayedEvents(all);
      }
    },
    [debouncedSearch],
  );

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    setLoading(true);
    setError("");

    loadData({ signal: controller.signal })
      .catch((fetchError) => {
        if (cancelled || fetchError.code === "ERR_CANCELED") return;
        if (fetchError.response?.status === 401) return; // interceptor redirects
        setAllEvents([]);
        setDisplayedEvents([]);
        setError(
          getApiErrorMessage(
            fetchError,
            "We couldn't load events. Please try again.",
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
  }, [loadData, retryNonce]);

  const refresh = useCallback(async () => {
    try {
      await loadData();
    } catch {
      // Mutation already succeeded; a stale list would be worse than the
      // last known data, so keep current rows and let the notice stand.
    }
  }, [loadData]);

  const stats = useMemo(() => {
    const now = Date.now();
    const upcoming = allEvents.filter(
      (event) => new Date(event.dateTime).getTime() > now,
    );

    return {
      total: allEvents.length,
      upcoming: upcoming.length,
      past: allEvents.length - upcoming.length,
      soldOut: upcoming.filter((event) => Number(event.availableSeats) <= 0)
        .length,
      seats: upcoming.reduce(
        (sum, event) => sum + Math.max(Number(event.availableSeats) || 0, 0),
        0,
      ),
    };
  }, [allEvents]);

  const openCreate = () => {
    setEditingEvent(null);
    setFormOpen(true);
  };

  const openEdit = (event) => {
    setEditingEvent(event);
    setFormOpen(true);
  };

  const handleSaveEvent = async (payload) => {
    setSuccessNotice("");

    const saved = editingEvent
      ? await updateEvent(editingEvent.id, payload)
      : await createEvent(payload);

    setSuccessNotice(
      editingEvent
        ? `"${saved.name}" updated successfully.`
        : `"${saved.name}" created successfully.`,
    );
    await refresh();
  };

  const handleDelete = async (event) => {
    setSuccessNotice("");
    const result = await deleteEvent(event.id);
    setSuccessNotice(
      result?.message || `"${event.name}" deleted successfully.`,
    );
    await refresh();
  };

  const handleAddSeats = async (event, seats) => {
    setSuccessNotice("");
    const updated = await addSeatsToEvent(event.id, seats);
    setSuccessNotice(
      `Added ${seats} seats to "${updated.name}". Available seats are now ${Number(updated.availableSeats)}.`,
    );
    await refresh();
  };

  const searching = hasActiveFilters({ name: debouncedSearch });

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-widest text-brand-600">
            ADMIN
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold text-ink-900">
            Event management
          </h1>
          <p className="mt-2 max-w-xl text-sm text-ink-500 sm:text-base">
            Create events, manage seats, and keep the catalog accurate.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-full bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700"
        >
          <Plus className="h-4.5 w-4.5" />
          New Event
        </button>
      </div>

      {successNotice && (
        <div
          className="mt-6 flex items-start justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
          role="status"
        >
          <p className="flex items-start gap-2.5">
            <CircleCheck className="mt-0.5 h-4.5 w-4.5 shrink-0" />
            {successNotice}
          </p>
          <button
            type="button"
            onClick={() => setSuccessNotice("")}
            aria-label="Dismiss notification"
            className="rounded-full p-1 transition-colors hover:bg-emerald-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="mt-8">
        <AdminStats stats={stats} loading={loading} />
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-display text-xl font-bold text-ink-900">
          All events
        </h2>
        <label className="relative block w-full max-w-xs">
          <span className="sr-only">Search events by name</span>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4.5 w-4.5 -translate-y-1/2 text-ink-400" />
          <input
            type="search"
            placeholder="Search by event name…"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="h-11 w-full rounded-full border border-ink-200 bg-white pr-4 pl-10 text-sm text-ink-900 placeholder:text-ink-400 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100"
          />
        </label>
      </div>

      <div className="mt-5" aria-busy={loading}>
        {error ? (
          <div className="mx-auto max-w-lg rounded-3xl border border-ink-200/80 bg-white p-10 text-center shadow-sm">
            <CircleAlert className="mx-auto h-10 w-10 text-red-500" />
            <h3 className="mt-4 font-display text-xl font-bold text-ink-900">
              We couldn&apos;t load events
            </h3>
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
        ) : loading && displayedEvents.length === 0 ? (
          <TableSkeleton />
        ) : displayedEvents.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-ink-200 bg-white/60 p-10 text-center">
            <TicketX className="mx-auto h-10 w-10 text-ink-300" />
            <h3 className="mt-4 font-display text-xl font-bold text-ink-900">
              {searching ? "No events match your search" : "No events yet"}
            </h3>
            <p className="mx-auto mt-2 max-w-sm text-sm text-ink-500">
              {searching
                ? "Try a different event name, or clear the search to see the full catalog."
                : "Create your first event to start selling tickets."}
            </p>
            {searching ? (
              <button
                type="button"
                onClick={() => setSearchInput("")}
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-ink-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-600"
              >
                Clear search
              </button>
            ) : (
              <button
                type="button"
                onClick={openCreate}
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
              >
                <CalendarPlus className="h-4 w-4" />
                Create event
              </button>
            )}
          </div>
        ) : (
          <div
            className={`overflow-x-auto rounded-3xl border border-ink-200/80 bg-white shadow-sm ${
              loading ? "opacity-60 transition-opacity" : ""
            }`}
          >
            <table className="w-full min-w-[860px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-ink-100 text-xs tracking-wide text-ink-400 uppercase">
                  <th scope="col" className="px-6 py-4 font-semibold">Event</th>
                  <th scope="col" className="px-4 py-4 font-semibold">Category</th>
                  <th scope="col" className="px-4 py-4 font-semibold">Venue</th>
                  <th scope="col" className="px-4 py-4 font-semibold">Date &amp; time</th>
                  <th scope="col" className="px-4 py-4 font-semibold">Price</th>
                  <th scope="col" className="px-4 py-4 font-semibold">Seats</th>
                  <th scope="col" className="px-6 py-4 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {displayedEvents.map((event) => {
                  const { icon: CategoryIcon, badge } =
                    getCategoryPresentation(event.category);
                  const seats = Number(event.availableSeats);

                  return (
                    <tr key={event.id} className="transition-colors hover:bg-ink-50">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                            <CategoryIcon className="h-5 w-5" />
                          </span>
                          <div>
                            <p className="font-semibold text-ink-900">{event.name}</p>
                            <p className="text-xs text-ink-400">{event.eventCode}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${badge}`}>
                          {event.category}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-ink-600">{event.venue}</td>
                      <td className="px-4 py-4 whitespace-nowrap text-ink-600">
                        {formatEventDateTime(event.dateTime)}
                      </td>
                      <td className="px-4 py-4 font-semibold whitespace-nowrap text-ink-900">
                        {formatPrice(event.ticketPrice)}
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`font-semibold ${
                            seats <= 0 ? "text-red-600" : seats <= 10 ? "text-amber-600" : "text-ink-900"
                          }`}
                        >
                          {seats}
                        </span>
                        <span className="text-ink-400"> left</span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(event)}
                            className="inline-flex items-center gap-1.5 rounded-full border border-ink-200 px-3 py-1.5 text-xs font-semibold text-ink-700 transition-colors hover:border-brand-300 hover:text-brand-700"
                            aria-label={`Edit ${event.name}`}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setAddSeatsTarget(event)}
                            className="inline-flex items-center gap-1.5 rounded-full border border-ink-200 px-3 py-1.5 text-xs font-semibold text-ink-700 transition-colors hover:border-brand-300 hover:text-brand-700"
                            aria-label={`Add seats to ${event.name}`}
                          >
                            <Armchair className="h-3.5 w-3.5" />
                            Add seats
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(event)}
                            className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600 transition-colors hover:bg-red-600 hover:text-white"
                            aria-label={`Delete ${event.name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <EventFormDialog
        open={formOpen}
        event={editingEvent}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSaveEvent}
      />
      <AddSeatsDialog
        event={addSeatsTarget}
        onClose={() => setAddSeatsTarget(null)}
        onSubmit={handleAddSeats}
      />
      <DeleteEventDialog
        event={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onSubmit={handleDelete}
      />
    </section>
  );
}
