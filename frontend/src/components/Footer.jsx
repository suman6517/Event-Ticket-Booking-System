import { Link } from "react-router-dom";
import { Ticket } from "lucide-react";

export default function Footer() {
  return (
    <footer className="border-t border-ink-200/70 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-6 px-4 py-10 sm:px-6 md:flex-row md:justify-between lg:px-8">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 text-white">
            <Ticket className="h-4.5 w-4.5" />
          </span>
          <span className="font-display text-base font-bold text-ink-900">
            Tixora
          </span>
        </Link>

        <nav className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-ink-500" aria-label="Footer">
          <Link to="/" className="transition-colors hover:text-brand-700">
            Discover events
          </Link>
          <Link to="/login" className="transition-colors hover:text-brand-700">
            Log in
          </Link>
          <Link to="/register" className="transition-colors hover:text-brand-700">
            Create account
          </Link>
        </nav>

        <p className="text-sm text-ink-400">
          © {new Date().getFullYear()} Tixora. Event tickets, handled simply.
        </p>
      </div>
    </footer>
  );
}
