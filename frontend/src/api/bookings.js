import { apiRequest } from "./client";

export function bookTickets(token, eventId, tickets, attendees = []) {
  return apiRequest(`/api/events/${eventId}/book`, {
    method: "POST",
    body: { tickets, attendees: attendees.map((name) => ({ name })) },
    token,
  });
}

export function addEventSeats(token, eventId, seats) {
  return apiRequest(`/api/events/${eventId}/add-seats`, {
    method: "POST",
    body: { seats },
    token,
  });
}

export function fetchMyBookings(token) {
  return apiRequest("/api/bookings/me", { token });
}

export function cancelBooking(token, bookingId) {
  return apiRequest(`/api/bookings/${bookingId}/cancel`, {
    method: "POST",
    token,
  });
}
