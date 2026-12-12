from datetime import date, datetime, time, timezone
from typing import Any

from app.models.event import EventCreateRequest, EventResponse, EventUpdateRequest
from app.repositories.event_repository import EventNotFoundError, EventRepository


class InvalidSearchFilterError(Exception):
    """Raised when search filter bounds are malformed or inverted."""


def _parse_date_filter(raw_value: str, *, is_end: bool) -> datetime:
    """Parse a date (YYYY-MM-DD) or ISO datetime string into UTC."""
    cleaned = raw_value.strip()
    try:
        if len(cleaned) == 10:
            parsed_date = date.fromisoformat(cleaned)
            boundary = time.max if is_end else time.min
            return datetime.combine(parsed_date, boundary, tzinfo=timezone.utc)
        parsed_dt = datetime.fromisoformat(cleaned.replace("Z", "+00:00"))
    except ValueError as exc:
        raise InvalidSearchFilterError(f"Invalid date filter: '{raw_value}'.") from exc

    if parsed_dt.tzinfo is None:
        return parsed_dt.replace(tzinfo=timezone.utc)
    return parsed_dt.astimezone(timezone.utc)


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

    def search_events(
        self,
        *,
        name: str | None = None,
        venue: str | None = None,
        category: str | None = None,
        start_date: str | None = None,
        end_date: str | None = None,
        min_price: float | None = None,
        max_price: float | None = None,
    ) -> list[EventResponse]:
        """Search upcoming events with validated date and price range filters."""
        if min_price is not None and max_price is not None and min_price > max_price:
            raise InvalidSearchFilterError("min_price cannot be greater than max_price.")

        parsed_start = (
            _parse_date_filter(start_date, is_end=False)
            if start_date and start_date.strip()
            else None
        )
        parsed_end = (
            _parse_date_filter(end_date, is_end=True)
            if end_date and end_date.strip()
            else None
        )
        if parsed_start is not None and parsed_end is not None and parsed_start > parsed_end:
            raise InvalidSearchFilterError("start_date cannot be after end_date.")

        docs = self._event_repository.search_upcoming(
            datetime.now(timezone.utc),
            name=name,
            venue=venue,
            category=category,
            start_date=parsed_start,
            end_date=parsed_end,
            min_price=min_price,
            max_price=max_price,
        )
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
