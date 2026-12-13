import {
  Armchair,
  CalendarClock,
  CalendarPlus,
  CircleCheck,
  TicketX,
} from "lucide-react";

const STATS = [
  { key: "total", label: "Total events", icon: CalendarPlus, iconClass: "bg-brand-50 text-brand-600" },
  { key: "upcoming", label: "Upcoming", icon: CalendarClock, iconClass: "bg-emerald-50 text-emerald-600" },
  { key: "past", label: "Past events", icon: CalendarClock, iconClass: "bg-ink-100 text-ink-500" },
  { key: "soldOut", label: "Sold out (upcoming)", icon: TicketX, iconClass: "bg-red-50 text-red-600" },
  { key: "seats", label: "Available seats (upcoming)", icon: Armchair, iconClass: "bg-amber-50 text-amber-600" },
];

export default function AdminStats({ stats, loading }) {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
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
            <p className="mt-3 flex items-center gap-1.5 font-display text-2xl font-bold text-ink-900 sm:text-3xl">
              {key === "upcoming" && (
                <CircleCheck className="h-5 w-5 shrink-0 text-emerald-500" aria-hidden="true" />
              )}
              {Number(stats[key] ?? 0).toLocaleString("en-IN")}
            </p>
          )}
          <p className="mt-1 text-sm text-ink-500">{label}</p>
        </div>
      ))}
    </div>
  );
}
