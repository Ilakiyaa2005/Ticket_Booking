import { useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { IconTicket } from "../common/Icons";

function getAdminPageTitle(pathname) {
  if (pathname === "/admin/events/new") return "Add Event";
  if (pathname.endsWith("/edit")) return "Edit Event";
  if (pathname.startsWith("/admin/events")) return "Events";
  if (pathname === "/admin/users") return "Users & Bookings";
  return "Dashboard";
}

export function AdminLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const pageTitle = getAdminPageTitle(location.pathname);

  const handleLogout = () => {
    logout();
    window.location.replace("/");
  };

  const navItemClass = ({ isActive }) =>
    `flex items-center rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
      isActive
        ? "bg-violet-600 text-white shadow-sm"
        : "text-slate-600 hover:bg-violet-50 hover:text-violet-700"
    }`;

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-5">
      <div>
        <div className="flex items-center gap-2.5 px-2 pb-6">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-violet-600 to-fuchsia-500 text-white">
            <IconTicket className="h-5 w-5" />
          </span>
          <div>
            <p className="font-display text-lg font-bold tracking-tight text-slate-900">
              SABHA
            </p>
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
              Admin Console
            </p>
          </div>
        </div>

        <nav aria-label="Admin navigation" className="space-y-1.5">
          <NavLink
            to="/admin"
            end
            onClick={() => setMobileMenuOpen(false)}
            className={navItemClass}
          >
            Dashboard
          </NavLink>
          <NavLink
            to="/admin/users"
            onClick={() => setMobileMenuOpen(false)}
            className={navItemClass}
          >
            Users &amp; Bookings
          </NavLink>
          <NavLink
            to="/admin/events"
            end
            onClick={() => setMobileMenuOpen(false)}
            className={navItemClass}
          >
            Events
          </NavLink>
          <NavLink
            to="/admin/events/new"
            onClick={() => setMobileMenuOpen(false)}
            className={navItemClass}
          >
            Add Event
          </NavLink>
        </nav>
      </div>

      <div className="pt-6">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full rounded-xl border border-violet-100 bg-violet-50 px-4 py-2.5 text-left text-sm font-medium text-slate-700 transition-colors hover:border-violet-300 hover:bg-violet-100 hover:text-violet-800"
        >
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 font-sans text-slate-900">
      <a
        href="#admin-main-content"
        className="visually-hidden fixed left-3 top-3 z-50 rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white"
      >
        Skip to main content
      </a>

      {/* Desktop Left Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-violet-100 bg-white lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Collapsible Sidebar Drawer */}
      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            aria-hidden="true"
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-slate-900/35"
          />
          <aside className="relative z-50 w-64 border-r border-violet-100 bg-white">
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-violet-100 bg-white/95 px-4 py-4 backdrop-blur-md sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle admin navigation"
              aria-expanded={mobileMenuOpen}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 lg:hidden"
            >
              Menu
            </button>
            <h1 className="font-display text-2xl font-bold text-slate-900">
              {pageTitle}
            </h1>
          </div>

          <div className="text-right">
            <p className="text-sm font-semibold text-slate-900">{user?.name}</p>
            <p className="text-xs text-slate-500">{user?.email}</p>
          </div>
        </header>

        <main id="admin-main-content" tabIndex={-1} className="flex-1 p-4 sm:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
