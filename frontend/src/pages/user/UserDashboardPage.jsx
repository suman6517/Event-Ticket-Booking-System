import { Link } from "react-router-dom";
import { CalendarDays, Search, Ticket } from "lucide-react";

import { useAuth } from "../../hooks/useAuth";

export default function UserDashboardPage() {
  const { user } = useAuth();

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-bold text-ink-900">
        {user?.email ? `Hi, ${user.email}` : "Your dashboard"}
      </h1>
      <p className="mt-2 max-w-xl text-sm text-ink-500 sm:text-base">
        Your bookings, passes, and upcoming events will live here.
      </p>

      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-2xl border border-ink-200/80 bg-white p-6 shadow-sm">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <Ticket className="h-5.5 w-5.5" />
          </span>
          <h2 className="mt-4 font-display text-lg font-semibold text-ink-900">
            My bookings
          </h2>
          <p className="mt-1 text-sm text-ink-500">
            Confirmed and cancelled tickets, with one-tap cancellation before
            an event starts.
          </p>
        </div>

        <div className="rounded-2xl border border-ink-200/80 bg-white p-6 shadow-sm">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <CalendarDays className="h-5.5 w-5.5" />
          </span>
          <h2 className="mt-4 font-display text-lg font-semibold text-ink-900">
            Upcoming events
          </h2>
          <p className="mt-1 text-sm text-ink-500">
            Events you&apos;ve booked for, in date order.
          </p>
        </div>

        <Link
          to="/"
          className="group rounded-2xl border border-ink-200/80 bg-white p-6 shadow-sm transition-all hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 transition-colors group-hover:bg-brand-600 group-hover:text-white">
            <Search className="h-5.5 w-5.5" />
          </span>
          <h2 className="mt-4 font-display text-lg font-semibold text-ink-900">
            Discover more
          </h2>
          <p className="mt-1 text-sm text-ink-500">
            Browse the full catalog and find your next outing.
          </p>
        </Link>
      </div>
    </section>
  );
}
