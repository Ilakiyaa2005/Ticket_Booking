import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ErrorBanner, SuccessBanner } from "../components/common/StateFeedback";
import { useAuth } from "../context/AuthContext";

export function RegisterPage() {
  const { register, login } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSubmitting(true);
    try {
      await register({ name, email, password });
      await login({ email, password });
      setSuccess("Account created! Redirecting...");
      navigate("/events", { replace: true });
    } catch (err) {
      setError(err.message || "Registration failed. Please check your details.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-[calc(100vh-140px)] items-center justify-center overflow-hidden bg-gradient-to-br from-fuchsia-100 via-white to-violet-100 px-4 py-14 sm:px-6">
      <div
        aria-hidden="true"
        className="absolute -right-20 top-8 h-72 w-72 rounded-full bg-fuchsia-300/40 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-24 -left-20 h-80 w-80 rounded-full bg-violet-300/45 blur-3xl"
      />

      <div className="relative w-full max-w-md rounded-3xl border border-slate-200 bg-white/95 p-8 shadow-2xl backdrop-blur-xl dark:border-white/15 dark:bg-card/90">
        <p className="text-xs font-semibold uppercase tracking-widest text-rose-500 dark:text-mint">
          Join SABHA
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold text-slate-950 dark:text-white">
          Create your account
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
          Register once to explore live Indian events and reserve seats in INR.
        </p>

        <div className="mt-5 space-y-3">
          <ErrorBanner message={error} />
          <SuccessBanner message={success} />
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="reg-name"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300"
            >
              Full name
            </label>
            <input
              id="reg-name"
              type="text"
              autoComplete="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Aarav Sharma"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 dark:border-white/15 dark:bg-cinema dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="reg-email"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300"
            >
              Email address
            </label>
            <input
              id="reg-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="aarav@example.com"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 dark:border-white/15 dark:bg-cinema dark:text-white"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="reg-password"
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
            <p id="reg-password-hint" className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Minimum 8 characters.
            </p>
            <input
              id="reg-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              aria-describedby="reg-password-hint"
              minLength={8}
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
            {submitting ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <p className="mt-6 border-t border-slate-200 pt-4 text-center text-sm text-slate-600 dark:border-white/10 dark:text-slate-400">
          Already registered?{" "}
          <Link
            to="/login"
            className="font-semibold text-violet-700 hover:underline dark:text-mint"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
