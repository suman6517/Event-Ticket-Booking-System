import { Link } from "react-router-dom";
import { Mail, Lock, LogIn } from "lucide-react";

const inputClass =
  "h-12 w-full rounded-xl border border-ink-200 bg-white pr-4 pl-11 text-sm text-ink-900 placeholder:text-ink-400 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100";

export default function LoginPage() {
  return (
    <section className="mx-auto flex max-w-md flex-col justify-center px-4 py-16 sm:px-6">
      <div className="rounded-3xl border border-ink-200/80 bg-white p-8 shadow-sm">
        <h1 className="font-display text-2xl font-bold text-ink-900">
          Welcome back
        </h1>
        <p className="mt-2 text-sm text-ink-500">
          Log in to book tickets and manage your bookings.
        </p>

        <form
          className="mt-8 flex flex-col gap-4"
          onSubmit={(event) => event.preventDefault()}
        >
          <label className="relative block">
            <span className="sr-only">Email address</span>
            <Mail className="pointer-events-none absolute top-1/2 left-4 h-4.5 w-4.5 -translate-y-1/2 text-ink-400" />
            <input
              type="email"
              required
              autoComplete="email"
              placeholder="Email address"
              className={inputClass}
            />
          </label>

          <label className="relative block">
            <span className="sr-only">Password</span>
            <Lock className="pointer-events-none absolute top-1/2 left-4 h-4.5 w-4.5 -translate-y-1/2 text-ink-400" />
            <input
              type="password"
              required
              autoComplete="current-password"
              placeholder="Password"
              className={inputClass}
            />
          </label>

          <button
            type="submit"
            className="mt-2 inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-brand-600 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700"
          >
            <LogIn className="h-4.5 w-4.5" />
            Log in
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-ink-500">
          New to Tixora?{" "}
          <Link to="/register" className="font-semibold text-brand-700 hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </section>
  );
}
