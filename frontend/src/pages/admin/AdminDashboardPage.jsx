import { CalendarPlus, Armchair, ListChecks } from "lucide-react";

const tiles = [
  {
    icon: CalendarPlus,
    title: "Manage events",
    text: "Create and update events with codes, venues, pricing, and schedules.",
  },
  {
    icon: Armchair,
    title: "Add seats",
    text: "Increase availability on published events without disturbing bookings.",
  },
  {
    icon: ListChecks,
    title: "Catalog health",
    text: "Keep listings accurate — sold-out and past events are handled safely.",
  },
];

export default function AdminDashboardPage() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <p className="text-xs font-bold tracking-widest text-brand-600">ADMIN</p>
      <h1 className="mt-2 font-display text-3xl font-bold text-ink-900">
        Event management
      </h1>
      <p className="mt-2 max-w-xl text-sm text-ink-500 sm:text-base">
        Everything needed to run the catalog — events, seats, and schedules —
        will be managed from here.
      </p>

      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tiles.map(({ icon: Icon, title, text }) => (
          <div
            key={title}
            className="rounded-2xl border border-ink-200/80 bg-white p-6 shadow-sm"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
              <Icon className="h-5.5 w-5.5" />
            </span>
            <h2 className="mt-4 font-display text-lg font-semibold text-ink-900">
              {title}
            </h2>
            <p className="mt-1 text-sm text-ink-500">{text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
