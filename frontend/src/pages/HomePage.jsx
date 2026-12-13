import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  Music4,
  Search,
  ShieldCheck,
  Sparkles,
  Ticket,
  Trophy,
  Drama,
  Mic2,
} from "lucide-react";

const categories = [
  { name: "Concerts", value: "concert", icon: Music4, hint: "Live music & festivals" },
  { name: "Conferences", value: "conference", icon: Mic2, hint: "Summits & meetups" },
  { name: "Sports", value: "sports", icon: Trophy, hint: "Matches & tournaments" },
  { name: "Theatre", value: "theatre", icon: Drama, hint: "Plays & performances" },
];

const steps = [
  {
    icon: Search,
    title: "Discover",
    text: "Search and filter events by name, venue, category, date, and price.",
  },
  {
    icon: Ticket,
    title: "Book in seconds",
    text: "Pick your seats count and check out — availability updates instantly and safely.",
  },
  {
    icon: ShieldCheck,
    title: "Manage anytime",
    text: "View your bookings in one place and cancel before the event starts.",
  },
];

export default function HomePage() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");

  const handleSearch = (event) => {
    event.preventDefault();
    const term = searchTerm.trim();
    navigate(term ? `/events?name=${encodeURIComponent(term)}` : "/events");
  };
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-ink-950 text-white">
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-brand-700/60 via-ink-950 to-ink-950"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -top-32 right-0 h-96 w-96 rounded-full bg-brand-500/25 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-brand-100">
            <Sparkles className="h-3.5 w-3.5 text-accent-400" />
            CONCERTS · CONFERENCES · SPORTS · THEATRE
          </p>
          <h1 className="mt-6 max-w-2xl font-display text-4xl leading-tight font-bold sm:text-5xl lg:text-6xl">
            Your next great event is one booking away.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-200 sm:text-lg">
            Discover upcoming events, filter by what you love, and book your
            seats in seconds — with instant confirmation and easy cancellation.
          </p>

          <form
            className="mt-8 flex max-w-xl flex-col gap-3 sm:flex-row"
            onSubmit={handleSearch}
          >
            <label className="relative flex-1">
              <span className="sr-only">Search events</span>
              <Search className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-ink-400" />
              <input
                type="search"
                placeholder="Search events, venues, categories…"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                className="h-13 w-full rounded-full border border-white/15 bg-white/95 pr-4 pl-12 text-sm text-ink-900 shadow-lg placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-brand-400"
              />
            </label>
            <button
              type="submit"
              className="inline-flex h-13 items-center justify-center gap-2 rounded-full bg-brand-600 px-6 text-sm font-semibold text-white shadow-lg transition-colors hover:bg-brand-500"
            >
              Search events
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <dl className="mt-12 flex flex-wrap gap-x-10 gap-y-4">
            {[
              ["Live catalog", "Upcoming events, always fresh"],
              ["Instant booking", "Seats reserved in real time"],
              ["Free cancellation", "Up until the event starts"],
            ].map(([stat, label]) => (
              <div key={label}>
                <dt className="sr-only">{label}</dt>
                <dd className="font-display text-base font-semibold">{stat}</dd>
                <dd className="text-sm text-ink-300">{label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-ink-900 sm:text-3xl">
              Browse by category
            </h2>
            <p className="mt-2 text-sm text-ink-500 sm:text-base">
              Whatever you&apos;re into, there&apos;s a ticket with your name on it.
            </p>
          </div>
          <CalendarDays className="hidden h-8 w-8 text-brand-300 sm:block" aria-hidden="true" />
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map(({ name, value, icon: Icon, hint }) => (
            <Link
              key={name}
              to={`/events?category=${value}`}
              className="group rounded-2xl border border-ink-200/80 bg-white p-6 shadow-sm transition-all hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 transition-colors group-hover:bg-brand-600 group-hover:text-white">
                <Icon className="h-5.5 w-5.5" />
              </span>
              <h3 className="mt-4 font-display text-lg font-semibold text-ink-900">
                {name}
              </h3>
              <p className="mt-1 text-sm text-ink-500">{hint}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="border-y border-ink-200/70 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <h2 className="text-center font-display text-2xl font-bold text-ink-900 sm:text-3xl">
            Booking, without the friction
          </h2>
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {steps.map(({ icon: Icon, title, text }, index) => (
              <div key={title} className="relative text-center md:text-left">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-ink-900 text-white md:mx-0">
                  <Icon className="h-6 w-6" />
                </span>
                <p className="mt-4 text-xs font-bold tracking-widest text-brand-600">
                  STEP {index + 1}
                </p>
                <h3 className="mt-1 font-display text-lg font-semibold text-ink-900">
                  {title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-500">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-700 to-brand-500 px-6 py-14 text-center text-white shadow-lg sm:px-12">
          <h2 className="mx-auto max-w-xl font-display text-3xl font-bold">
            Never miss a moment worth attending.
          </h2>
          <p className="mx-auto mt-3 max-w-md text-sm text-brand-100 sm:text-base">
            Create your free account to start booking, track your tickets, and
            cancel with confidence.
          </p>
          <Link
            to="/register"
            className="mt-8 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-brand-700 shadow transition-transform hover:-translate-y-0.5"
          >
            Create free account
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </>
  );
}
