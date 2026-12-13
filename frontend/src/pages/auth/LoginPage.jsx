import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Loader2, LogIn, Mail } from "lucide-react";

import FormAlert from "../../components/auth/FormAlert";
import PasswordField from "../../components/auth/PasswordField";
import { loginUser } from "../../api/auth";
import { useAuth } from "../../hooks/useAuth";
import { getApiErrorMessage } from "../../utils/apiError";
import {
  validateEmail,
  validateLoginPassword,
} from "../../utils/authValidation";

const emailInputClass = (hasError) =>
  `h-12 w-full rounded-xl border bg-white pr-4 pl-11 text-sm text-ink-900 placeholder:text-ink-400 focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 ${
    hasError
      ? "border-red-300 focus:border-red-400 focus:ring-red-100"
      : "border-ink-200 focus:border-brand-400 focus:ring-brand-100"
  }`;

export default function LoginPage() {
  const { isAuthenticated, isLoading, user, setSession } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const notice = location.state?.notice;
  const intendedPath = location.state?.from;

  const [email, setEmail] = useState(location.state?.email || "");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Already signed in (e.g. refreshing /login with a valid session):
  // send the user to their area instead of showing the form.
  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      navigate(user?.role === "ADMIN" ? "/admin" : "/dashboard", {
        replace: true,
      });
    }
    // Runs when auth state settles after mount/login redirects handle the rest.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoading, isAuthenticated]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    const errors = {
      email: validateEmail(email),
      password: validateLoginPassword(password),
    };
    setFieldErrors(errors);
    setFormError("");

    if (errors.email || errors.password) {
      return;
    }

    setSubmitting(true);

    try {
      const response = await loginUser(email.trim(), password);
      const { token, user: loggedInUser } = response.data;

      setSession(token, loggedInUser);

      // Preserve the intended destination when it is valid for this role;
      // otherwise send USERs to /dashboard and ADMINs to /admin.
      const roleHome = loggedInUser.role === "ADMIN" ? "/admin" : "/dashboard";
      const target =
        intendedPath && (roleHome === "/admin" || intendedPath !== "/admin")
          ? intendedPath
          : roleHome;

      navigate(target, { replace: true });
    } catch (error) {
      setFormError(
        getApiErrorMessage(error, "Login failed. Please try again."),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto flex max-w-md flex-col justify-center px-4 py-16 sm:px-6">
      <div className="rounded-3xl border border-ink-200/80 bg-white p-8 shadow-sm">
        <h1 className="font-display text-2xl font-bold text-ink-900">
          Welcome back
        </h1>
        <p className="mt-2 text-sm text-ink-500">
          Log in to book tickets and manage your bookings.
        </p>

        {notice && !formError && (
          <div className="mt-6">
            <FormAlert variant="success">{notice}</FormAlert>
          </div>
        )}
        {formError && (
          <div className="mt-6">
            <FormAlert variant="error">{formError}</FormAlert>
          </div>
        )}

        <form className="mt-8 flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
          <div>
            <label className="relative block">
              <span className="sr-only">Email address</span>
              <Mail className="pointer-events-none absolute top-1/2 left-4 h-4.5 w-4.5 -translate-y-1/2 text-ink-400" />
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="Email address"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  if (fieldErrors.email) {
                    setFieldErrors((prev) => ({ ...prev, email: "" }));
                  }
                }}
                disabled={submitting}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? "email-error" : undefined}
                className={emailInputClass(fieldErrors.email)}
              />
            </label>
            {fieldErrors.email && (
              <p id="email-error" role="alert" className="mt-1.5 text-sm text-red-600">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <PasswordField
            id="password"
            label="Password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              if (fieldErrors.password) {
                setFieldErrors((prev) => ({ ...prev, password: "" }));
              }
            }}
            error={fieldErrors.password}
            disabled={submitting}
          />

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-brand-600 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4.5 w-4.5 animate-spin" />
                Logging in…
              </>
            ) : (
              <>
                <LogIn className="h-4.5 w-4.5" />
                Log in
              </>
            )}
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
