import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { IconTicket } from "../common/Icons";

export function Navbar() {
  const { isAuthenticated, isAdmin, user, logout } = useAuth();
  const homePath = isAuthenticated ? (isAdmin ? "/admin" : "/events") : "/";

  const handleLogout = () => {
    logout();
    window.location.replace("/");
  };

  const navLinkClass = ({ isActive }) =>
    `rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
      isActive
        ? "bg-violet-100 text-violet-800 dark:bg-white/15 dark:text-white"
        : "text-slate-600 hover:text-violet-700 dark:text-slate-300 dark:hover:text-white"
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-white/10 dark:bg-cinema/90">
      <a
        href="#main-content"
        className="visually-hidden fixed left-3 top-3 z-50 rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white"
      >
        Skip to main content
      </a>

      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <Link to={homePath} className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-violet-600 to-purple-500 text-white shadow-sm">
            <IconTicket className="h-5 w-5" />
          </span>
          <span className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            SABHA
          </span>
        </Link>

        <nav aria-label="Primary" className="flex flex-wrap items-center gap-2 sm:gap-3">
          <NavLink to={isAuthenticated ? "/events" : "/"} end className={navLinkClass}>
            Events
          </NavLink>

          {isAuthenticated ? (
            <>
              <NavLink to="/bookings" className={navLinkClass}>
                My Bookings
              </NavLink>
              {isAdmin ? (
                <NavLink to="/admin" className={navLinkClass}>
                  Admin
                </NavLink>
              ) : null}
              <span className="hidden pl-2 text-xs font-medium text-slate-500 dark:text-slate-400 md:inline">
                {user?.name}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-full border border-slate-300 px-4 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-white/20 dark:text-white dark:hover:bg-white/10"
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={navLinkClass}>
                Sign in
              </NavLink>
              <Link
                to="/register"
                className="rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-2 text-xs font-semibold text-white shadow-sm transition-opacity hover:opacity-90"
              >
                Join Us
              </Link>
            </>
          )}

        </nav>
      </div>
    </header>
  );
}
