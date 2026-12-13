import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  CalendarClock,
  CircleAlert,
  CircleCheck,
  RotateCcw,
  Search,
  Ticket,
  X,
} from "lucide-react";

import { cancelBooking, listMyBookings } from "../../api/bookings";
import BookingCard from "../../components/dashboard/BookingCard";
import CancelBookingDialog from "../../components/dashboard/CancelBookingDialog";
import DashboardStats from "../../components/dashboard/DashboardStats";
import FormAlert from "../../components/auth/FormAlert";
import { useAuth } from "../../hooks/useAuth";
import { getApiErrorMessage } from "../../utils/apiError";

const TABS = [
  { key: "overview", label: "Overview" },
  { key: "bookings", label: "My Bookings" },
  { key: "upcoming", label: "Upcoming Tickets" },
];

const byBookedAtDesc = (a, b) =>
  new Date(b.bookedAt).getTime() - new Date(a.bookedAt).getTime();

const byEventDateAsc = (a, b) =>
  new Date(a.event?.dateTime).getTime() - new Date(b.event?.dateTime).getTime();

function BookingCardSkeleton() {
  return (
    <div className="rounded-3xl border border-ink-200/80 bg-white p-6 shadow-sm" aria-hidden="true">
      <div className="flex items-start justify-between">
        <div className="h-6 w-1/2 animate-pulse rounded-lg bg-ink-100" />
        <div className="h-7 w-24 animate-pulse rounded-full bg-ink-100" />
      </div>
      <div className="mt-5 space-y-2.5">
        <div className="h-4 w-3/4 animate-pulse rounded-lg bg-ink-100" />
        <div className="h-4 w-1/2 animate-pulse rounded-lg bg-ink-100" />
      </div>
    </div>
  );
}

function SectionEmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="rounded-3xl border border-dashed border-ink-200 bg-white/60 p-10 text-center">
      <Icon className="mx-auto h-10 w-10 text-ink-300" />
      <h3 className="mt-4 font-display text-lg font-bold text-ink-900">{title}</h3>
      <p className="mx-auto mt-2 max-w-sm text-sm text-ink-500">{text}</p>
      {action}
    </div>
  );
}

export default function UserDashboardPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const activeTab = TABS.some((tab) => tab.key === searchParams.get("tab"))
    ? searchParams.get("tab")
    : "overview";

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryNonce, setRetryNonce] = useState(0);

  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState("");
  const [successNotice, setSuccessNotice] = useState("");

  const fetchBookings = useCallback(async ({ signal } = {}) => {
    const results = await listMyBookings({ signal });
    return [...results].sort(byBookedAtDesc);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    setLoading(true);
    setError("");

    fetchBookings({ signal: controller.signal })
      .then((sorted) => {
        if (!cancelled) setBookings(sorted);
      })
      .catch((fetchError) => {
        if (cancelled || fetchError.code === "ERR_CANCELED") return;
        if (fetchError.response?.status === 401) return; // interceptor redirects
        setBookings([]);
        setError(
          getApiErrorMessage(
            fetchError,
            "We couldn't load your bookings. Please try again.",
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
  }, [fetchBookings, retryNonce]);

  const stats = useMemo(() => {
    let confirmed = 0;
    let cancelledCount = 0;
    let upcoming = 0;
    const now = Date.now();

    for (const booking of bookings) {
      if (booking.status === "confirmed") {
        confirmed += 1;
        if (new Date(booking.event?.dateTime).getTime() > now) {
          upcoming += 1;
        }
      } else if (booking.status === "cancelled") {
        cancelledCount += 1;
      }
    }

    return {
      total: bookings.length,
      confirmed,
      cancelled: cancelledCount,
      upcoming,
    };
  }, [bookings]);

  const upcomingBookings = useMemo(
    () =>
      bookings
        .filter(
          (booking) =>
            booking.status === "confirmed" &&
            new Date(booking.event?.dateTime).getTime() > Date.now(),
        )
        .sort(byEventDateAsc),
    [bookings],
  );

  const selectTab = (tab) => {
    setSearchParams(tab === "overview" ? {} : { tab }, { replace: true });
  };

  const openCancelDialog = (booking) => {
    setCancelError("");
    setCancelTarget(booking);
  };

  const closeCancelDialog = () => {
    if (cancelling) return;
    setCancelTarget(null);
    setCancelError("");
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget || cancelling) return;

    const target = cancelTarget;
    setCancelling(true);
    setCancelError("");
    setSuccessNotice("");

    try {
      const updated = await cancelBooking(target.id);

      setCancelTarget(null);
      setSuccessNotice(
        `Booking #${updated.id} cancelled successfully. Its seats have been returned to ${updated.event?.name || "the event"}.`,
      );

      // Refresh from the backend so history/upcoming/stats are authoritative.
      try {
        setBookings(await fetchBookings());
      } catch {
        setBookings((prev) =>
          prev.map((booking) =>
            booking.id === updated.id ? updated : booking,
          ),
        );
      }
    } catch (cancelError_) {
      if (cancelError_.response?.status === 401) return; // interceptor redirects

      setCancelError(
        getApiErrorMessage(cancelError_, "Cancellation failed. Please try again."),
      );

      // The booking may already be cancelled/started server-side — resync
      // the list so the card reflects the backend truth.
      if (cancelError_.response?.status === 400) {
        fetchBookings()
          .then(setBookings)
          .catch(() => {});
      }
    } finally {
      setCancelling(false);
    }
  };

  const discoverLink = (
    <Link
      to="/events"
      className="mt-6 inline-flex items-center gap-2 rounded-full bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
    >
      <Search className="h-4 w-4" />
      Discover Events
    </Link>
  );

  const renderBookingList = (list) => (
    <div className="grid gap-5">
      {list.map((booking) => (
        <BookingCard
          key={booking.id}
          booking={booking}
          onCancelRequest={openCancelDialog}
          cancelling={cancelling && cancelTarget?.id === booking.id}
        />
      ))}
    </div>
  );

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-ink-900">
            {user?.email ? `Hi, ${user.email}` : "Your dashboard"}
          </h1>
          <p className="mt-2 max-w-xl text-sm text-ink-500 sm:text-base">
            Your bookings, upcoming tickets, and history — all in one place.
          </p>
        </div>
        <Link
          to="/events"
          className="inline-flex items-center gap-2 rounded-full bg-ink-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-600"
        >
          <Search className="h-4 w-4" />
          Discover Events
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {successNotice && (
        <div className="mt-6 flex items-start justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status">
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
        <DashboardStats stats={stats} loading={loading} />
      </div>

      {/* Tabs */}
      <div
        className="mt-10 flex gap-1 overflow-x-auto rounded-full border border-ink-200/80 bg-white p-1.5 shadow-sm"
        role="tablist"
        aria-label="Dashboard sections"
      >
        {TABS.map((tab) => {
          const selected = activeTab === tab.key;
          const count =
            tab.key === "bookings"
              ? stats.total
              : tab.key === "upcoming"
                ? stats.upcoming
                : null;

          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => selectTab(tab.key)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold whitespace-nowrap transition-colors ${
                selected
                  ? "bg-ink-900 text-white shadow-sm"
                  : "text-ink-600 hover:bg-ink-100 hover:text-ink-900"
              }`}
            >
              {tab.label}
              {count !== null && !loading && (
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                    selected ? "bg-white/20 text-white" : "bg-brand-50 text-brand-700"
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab panels */}
      <div className="mt-8" aria-busy={loading}>
        {error ? (
          <div className="mx-auto max-w-lg rounded-3xl border border-ink-200/80 bg-white p-10 text-center shadow-sm">
            <CircleAlert className="mx-auto h-10 w-10 text-red-500" />
            <h2 className="mt-4 font-display text-xl font-bold text-ink-900">
              We couldn&apos;t load your bookings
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
        ) : loading && bookings.length === 0 ? (
          <div className="grid gap-5">
            <BookingCardSkeleton />
            <BookingCardSkeleton />
          </div>
        ) : activeTab === "overview" ? (
          <div className="space-y-12">
            <div>
              <div className="flex items-center justify-between gap-4">
                <h2 className="flex items-center gap-2 font-display text-xl font-bold text-ink-900">
                  <CalendarClock className="h-5 w-5 text-brand-600" />
                  Upcoming tickets
                </h2>
                {upcomingBookings.length > 0 && (
                  <button
                    type="button"
                    onClick={() => selectTab("upcoming")}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline"
                  >
                    View all
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}
              </div>
              <div className="mt-5">
                {upcomingBookings.length === 0 ? (
                  <SectionEmptyState
                    icon={Ticket}
                    title="No upcoming tickets yet"
                    text="When you book an event, your upcoming tickets will appear here."
                    action={discoverLink}
                  />
                ) : (
                  renderBookingList(upcomingBookings.slice(0, 3))
                )}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-xl font-bold text-ink-900">
                  Recent bookings
                </h2>
                {bookings.length > 3 && (
                  <button
                    type="button"
                    onClick={() => selectTab("bookings")}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline"
                  >
                    View all
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}
              </div>
              <div className="mt-5">
                {bookings.length === 0 ? (
                  <SectionEmptyState
                    icon={Ticket}
                    title="No bookings yet"
                    text="You haven't booked any tickets yet. Find an event you'd love and grab your seats."
                    action={discoverLink}
                  />
                ) : (
                  renderBookingList(bookings.slice(0, 3))
                )}
              </div>
            </div>
          </div>
        ) : activeTab === "bookings" ? (
          <div>
            <h2 className="font-display text-xl font-bold text-ink-900">
              My Bookings
            </h2>
            <p className="mt-1 text-sm text-ink-500">
              Confirmed and cancelled bookings, newest first.
            </p>
            <div className="mt-5">
              {bookings.length === 0 ? (
                <SectionEmptyState
                  icon={Ticket}
                  title="No bookings yet"
                  text="Your confirmed and cancelled bookings will be listed here."
                  action={discoverLink}
                />
              ) : (
                renderBookingList(bookings)
              )}
            </div>
          </div>
        ) : (
          <div>
            <h2 className="font-display text-xl font-bold text-ink-900">
              Upcoming Tickets
            </h2>
            <p className="mt-1 text-sm text-ink-500">
              Confirmed bookings for events that haven&apos;t started yet.
            </p>
            <div className="mt-5">
              {upcomingBookings.length === 0 ? (
                <SectionEmptyState
                  icon={CalendarClock}
                  title="Nothing coming up"
                  text="You have no upcoming confirmed bookings. Discover an event and book your seats."
                  action={discoverLink}
                />
              ) : (
                renderBookingList(upcomingBookings)
              )}
            </div>
          </div>
        )}
      </div>

      <CancelBookingDialog
        booking={cancelTarget}
        cancelling={cancelling}
        error={cancelError}
        onClose={closeCancelDialog}
        onConfirm={handleConfirmCancel}
      />
    </section>
  );
}
