import { apiRequest } from "./client";

export function fetchAdminUsersWithBookings(token) {
  return apiRequest("/api/admin/users/bookings", { token });
}
