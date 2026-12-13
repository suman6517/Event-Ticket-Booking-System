import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Loader2, Mail, UserPlus } from "lucide-react";

import FormAlert from "../../components/auth/FormAlert";
import PasswordField from "../../components/auth/PasswordField";
import { registerUser } from "../../api/auth";
import { useAuth } from "../../hooks/useAuth";
import { getApiErrorMessage } from "../../utils/apiError";
import {
  validateEmail,
  validateRegisterPassword,
} from "../../utils/authValidation";

const emailInputClass = (hasError) =>
  `h-12 w-full rounded-xl border bg-white pr-4 pl-11 text-sm text-ink-900 placeholder:text-ink-400 focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 ${
    hasError
      ? "border-red-300 focus:border-red-400 focus:ring-red-100"
      : "border-ink-200 focus:border-brand-400 focus:ring-brand-100"
  }`;

export default function RegisterPage() {
  const { isAuthenticated, isLoading, user } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      navigate(user?.role === "ADMIN" ? "/admin" : "/dashboard", {
        replace: true,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoading, isAuthenticated]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    const errors = {
      email: validateEmail(email),
      password: validateRegisterPassword(password),
    };
    setFieldErrors(errors);
    setFormError("");

    if (errors.email || errors.password) {
      return;
    }

    setSubmitting(true);

    try {
      const response = await registerUser(email.trim(), password);

      // Registration always creates a USER on the backend and does not log
      // the user in — send them to login with a confirmation notice.
      navigate("/login", {
        replace: true,
        state: {
          notice: `${response.message} Please log in.`,
          email: email.trim(),
        },
      });
    } catch (error) {
      setFormError(
        getApiErrorMessage(error, "Registration failed. Please try again."),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto flex max-w-md flex-col justify-center px-4 py-16 sm:px-6">
      <div className="rounded-3xl border border-ink-200/80 bg-white p-8 shadow-sm">
        <h1 className="font-display text-2xl font-bold text-ink-900">
          Create your account
        </h1>
        <p className="mt-2 text-sm text-ink-500">
          Book tickets, track your bookings, and cancel anytime before an
          event starts.
        </p>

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

          <div>
            <PasswordField
              id="password"
              label="Password"
              autoComplete="new-password"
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
            {!fieldErrors.password && (
              <p className="mt-1.5 text-sm text-ink-400">
                At least 8 characters, including a letter and a number.
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-brand-600 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4.5 w-4.5 animate-spin" />
                Creating account…
              </>
            ) : (
              <>
                <UserPlus className="h-4.5 w-4.5" />
                Create account
              </>
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-ink-500">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-brand-700 hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </section>
  );
}
