import { Link } from "react-router-dom";
import { IconTicket } from "../common/Icons";
import { useAuth } from "../../context/AuthContext";

export function Footer() {
  const { isAuthenticated } = useAuth();

  return (
    <footer className="mt-20 border-t border-violet-200/70 bg-gradient-to-b from-white to-violet-50/70 py-12 dark:border-white/10 dark:bg-card dark:from-card dark:to-cinema">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:grid-cols-2 lg:grid-cols-4 sm:px-6 lg:px-8">
        <div className="lg:col-span-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-tr from-violet-600 to-purple-500 text-white">
              <IconTicket className="h-4 w-4" />
            </span>
            <p className="font-display text-lg font-bold text-slate-900 dark:text-white">
              SABHA
            </p>
          </div>
          <p className="mt-3 max-w-md text-sm text-slate-600 dark:text-slate-400">
            Your premier destination for live concerts, conferences, sports
            matches, and theatre tickets across India.
          </p>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
            Quick Links
          </h3>
          <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
            <li>
              <Link to={isAuthenticated ? "/events" : "/"} className="hover:text-violet-700 dark:hover:text-violet-300">
                Browse Events
              </Link>
            </li>
            <li>
              <Link to="/bookings" className="hover:text-violet-700 dark:hover:text-violet-300">
                My Bookings
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
            Account
          </h3>
          <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
            <li>
              <Link to="/login" className="hover:text-violet-700 dark:hover:text-violet-300">
                Sign in
              </Link>
            </li>
            <li>
              <Link to="/register" className="hover:text-violet-700 dark:hover:text-violet-300">
                Create Account
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
