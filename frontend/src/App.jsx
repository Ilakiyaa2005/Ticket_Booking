import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AdminLayout } from "./components/admin/AdminLayout";
import { LoadingState } from "./components/common/StateFeedback";
import { Footer } from "./components/layout/Footer";
import { Navbar } from "./components/layout/Navbar";
import { AdminRoute, ProtectedRoute } from "./components/layout/ProtectedRoute";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { CategoryEventsPage } from "./pages/CategoryEventsPage";
import { EventDetailPage } from "./pages/EventDetailPage";
import { HomePage } from "./pages/HomePage";
import { LoginPage } from "./pages/LoginPage";
import { MyBookingsPage } from "./pages/MyBookingsPage";
import { RegisterPage } from "./pages/RegisterPage";
import { AdminDashboardPage } from "./pages/admin/AdminDashboardPage";
import { AdminEventFormPage } from "./pages/admin/AdminEventFormPage";
import { AdminEventsPage } from "./pages/admin/AdminEventsPage";
import { AdminUsersPage } from "./pages/admin/AdminUsersPage";

function UserShell({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-cinema dark:text-white">
      <Navbar />
      <main id="main-content" tabIndex={-1} className="flex-1">
        {children}
      </main>
      <Footer />
    </div>
  );
}

function HomeRoute() {
  const { isAuthenticated, isAdmin, loading } = useAuth();

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <LoadingState label="Checking your session..." />
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to={isAdmin ? "/admin" : "/events"} replace />;
  }

  return (
    <UserShell>
      <HomePage />
    </UserShell>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter
        future={{
          v7_startTransition: true,
          v7_relativeSplatPath: true,
        }}
      >
        <Routes>
          <Route
            path="/"
            element={<HomeRoute />}
          />
          <Route
            path="/login"
            element={
              <UserShell>
                <LoginPage />
              </UserShell>
            }
          />
          <Route
            path="/events"
            element={
              <UserShell>
                <ProtectedRoute>
                  <HomePage />
                </ProtectedRoute>
              </UserShell>
            }
          />
          <Route
            path="/events/category/:category"
            element={
              <UserShell>
                <ProtectedRoute>
                  <CategoryEventsPage />
                </ProtectedRoute>
              </UserShell>
            }
          />
          <Route
            path="/register"
            element={
              <UserShell>
                <RegisterPage />
              </UserShell>
            }
          />
          <Route
            path="/events/:id"
            element={
              <UserShell>
                <ProtectedRoute>
                  <EventDetailPage />
                </ProtectedRoute>
              </UserShell>
            }
          />
          <Route
            path="/bookings"
            element={
              <UserShell>
                <ProtectedRoute>
                  <MyBookingsPage />
                </ProtectedRoute>
              </UserShell>
            }
          />

          {/* Dedicated Admin Layout (no user hero, Book buttons, or My Bookings) */}
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <AdminLayout />
              </AdminRoute>
            }
          >
            <Route index element={<AdminDashboardPage />} />
            <Route path="events" element={<AdminEventsPage />} />
            <Route path="users" element={<AdminUsersPage />} />
            <Route path="events/new" element={<AdminEventFormPage />} />
            <Route path="events/:id/edit" element={<AdminEventFormPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
