from datetime import datetime, timezone
from typing import Any

from app.models.event import EventCreateRequest, EventResponse, EventUpdateRequest
from app.repositories.event_repository import EventNotFoundError, EventRepository


def _ensure_utc(dt: datetime) -> datetime:
    """Guarantee a datetime returned from persistence is timezone-aware UTC."""
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def _to_event_response(document: dict[str, Any]) -> EventResponse:
    """Map a MongoDB event document to EventResponse."""
    return EventResponse(
        id=str(document["_id"]),
        event_code=document["event_code"],
        name=document["name"],
        venue=document["venue"],
        category=document["category"],
        start_time=_ensure_utc(document["start_time"]),
        ticket_price=float(document["ticket_price"]),
        available_seats=int(document["available_seats"]),
    )


class EventService:
    """Business logic for creating, listing, updating, and deleting events."""

    def __init__(self, event_repository: EventRepository) -> None:
        """Initialize EventService with an EventRepository."""
        self._event_repository = event_repository

    def create_event(self, payload: EventCreateRequest) -> EventResponse:
        """Create a new event with UTC timestamps and unique event_code."""
        created = self._event_repository.create_event(payload.model_dump())
        return _to_event_response(created)

    def list_upcoming_events(self) -> list[EventResponse]:
        """Return all events that have not yet started (UTC)."""
        now_utc = datetime.now(timezone.utc)
        docs = self._event_repository.list_upcoming(now_utc)
        return [_to_event_response(doc) for doc in docs]

    def get_event(self, event_id: str) -> EventResponse:
        """Retrieve a single event by ID."""
        doc = self._event_repository.find_by_id(event_id)
        if doc is None:
            raise EventNotFoundError("Event not found.")
        return _to_event_response(doc)

    def update_event(self, event_id: str, payload: EventUpdateRequest) -> EventResponse:
        """Update details of an existing event."""
        updates = payload.model_dump(exclude_unset=True, exclude_none=True)
        updated = self._event_repository.update_event(event_id, updates)
        return _to_event_response(updated)

    def delete_event(self, event_id: str) -> None:
        """Delete an event by ID or raise EventNotFoundError."""
        deleted = self._event_repository.delete_event(event_id)
        if not deleted:
            raise EventNotFoundError("Event not found.")
