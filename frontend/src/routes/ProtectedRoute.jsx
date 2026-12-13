import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";

import { useAuth } from "../hooks/useAuth";

/**
 * Route guard for authenticated areas.
 * - While a saved session is being verified, show a loading state instead
 *   of flash-redirecting on refresh.
 * - No token → redirect to /login (returning to the target after login).
 * - roles given and user's role not included → redirect to /dashboard.
 */
export default function ProtectedRoute({ roles }) {
  const { isAuthenticated, isLoading, user } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div
        className="flex items-center justify-center gap-3 px-4 py-24 text-ink-500"
        role="status"
      >
        <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
        <span className="text-sm font-medium">Restoring your session…</span>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (roles && !roles.includes(user?.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
