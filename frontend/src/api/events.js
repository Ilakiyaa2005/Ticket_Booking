import { apiRequest } from "./client";

export function fetchUpcomingEvents(token) {
  return apiRequest("/api/events", { token });
}

export function searchEvents(token, filters = {}) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      params.set(key, String(value).trim());
    }
  });
  const query = params.toString();
  return apiRequest(`/api/events/search${query ? `?${query}` : ""}`, { token });
}

export function fetchEventById(token, eventId) {
  return apiRequest(`/api/events/${eventId}`, { token });
}

export function createEvent(token, payload) {
  return apiRequest("/api/events", { method: "POST", body: payload, token });
}

export function updateEvent(token, eventId, payload) {
  return apiRequest(`/api/events/${eventId}`, {
    method: "PUT",
    body: payload,
    token,
  });
}

export function deleteEvent(token, eventId) {
  return apiRequest(`/api/events/${eventId}`, { method: "DELETE", token });
}
