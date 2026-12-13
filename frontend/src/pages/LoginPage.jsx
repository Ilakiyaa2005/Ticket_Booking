import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { ErrorBanner } from "../components/common/StateFeedback";
import { useAuth } from "../context/AuthContext";

export function LoginPage() {
  const { isAuthenticated, isAdmin, login, loading } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const loggedInUser = await login({ email, password });
      if (loggedInUser?.role === "admin") {
        navigate("/admin", { replace: true });
      } else {
        navigate("/events", { replace: true });
      }
    } catch (err) {
      setError(err.message || "Sign in failed. Please check your credentials.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <p className="text-center text-sm text-slate-600">Checking your session...</p>
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to={isAdmin ? "/admin" : "/events"} replace />;
  }

  return (
    <div className="relative flex min-h-[calc(100vh-140px)] items-center justify-center overflow-hidden bg-gradient-to-br from-violet-100 via-white to-indigo-100 px-4 py-14 sm:px-6">
      <div
        aria-hidden="true"
        className="absolute -left-20 top-10 h-72 w-72 rounded-full bg-violet-300/45 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-24 -right-20 h-80 w-80 rounded-full bg-fuchsia-200/60 blur-3xl"
      />

      <div className="relative w-full max-w-md rounded-3xl border border-slate-200 bg-white/95 p-8 shadow-2xl backdrop-blur-xl dark:border-white/15 dark:bg-card/90">
        <p className="text-xs font-semibold uppercase tracking-widest text-rose-500 dark:text-mint">
          Welcome Back
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold text-slate-950 dark:text-white">
          Sign in to SABHA
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
          Access upcoming shows, book tickets, and manage your reservations.
        </p>

        <div className="mt-5">
          <ErrorBanner message={error} />
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300"
            >
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 dark:border-white/15 dark:bg-cinema dark:text-white"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300"
              >
                Password
              </label>
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="text-xs font-medium text-slate-500 hover:text-violet-700 dark:text-slate-400 dark:hover:text-mint"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 dark:border-white/15 dark:bg-cinema dark:text-white"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 px-5 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-lg transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {submitting ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <p className="mt-6 border-t border-slate-200 pt-4 text-center text-sm text-slate-600 dark:border-white/10 dark:text-slate-400">
          New to SABHA?{" "}
          <Link
            to="/register"
            className="font-semibold text-violet-700 hover:underline dark:text-mint"
          >
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
