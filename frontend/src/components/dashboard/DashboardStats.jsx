import { CalendarClock, CircleCheck, CircleX, Ticket } from "lucide-react";

const STATS = [
  {
    key: "total",
    label: "Total bookings",
    icon: Ticket,
    iconClass: "bg-brand-50 text-brand-600",
  },
  {
    key: "confirmed",
    label: "Confirmed",
    icon: CircleCheck,
    iconClass: "bg-emerald-50 text-emerald-600",
  },
  {
    key: "cancelled",
    label: "Cancelled",
    icon: CircleX,
    iconClass: "bg-ink-100 text-ink-500",
  },
  {
    key: "upcoming",
    label: "Upcoming events",
    icon: CalendarClock,
    iconClass: "bg-amber-50 text-amber-600",
  },
];

export default function DashboardStats({ stats, loading }) {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {STATS.map(({ key, label, icon: Icon, iconClass }) => (
        <div
          key={key}
          className="rounded-2xl border border-ink-200/80 bg-white p-5 shadow-sm"
        >
          <span
            className={`flex h-10 w-10 items-center justify-center rounded-xl ${iconClass}`}
          >
            <Icon className="h-5 w-5" />
          </span>
          {loading ? (
            <div className="mt-4 h-8 w-14 animate-pulse rounded-lg bg-ink-100" aria-hidden="true" />
          ) : (
            <p className="mt-3 font-display text-3xl font-bold text-ink-900">
              {stats[key] ?? 0}
            </p>
          )}
          <p className="mt-1 text-sm text-ink-500">{label}</p>
        </div>
      ))}
    </div>
  );
}
