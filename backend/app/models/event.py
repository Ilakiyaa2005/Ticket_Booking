from datetime import datetime, timezone
from typing import Any

from pydantic import BaseModel, Field, field_validator


def _strip_non_empty(value: str, field_name: str) -> str:
    """Trim whitespace and reject blank strings."""
    cleaned = value.strip()
    if not cleaned:
        raise ValueError(f"{field_name} must not be blank.")
    return cleaned


def _normalize_utc(value: datetime) -> datetime:
    """Convert any datetime to timezone-aware UTC."""
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


def _ensure_whole_int(value: Any) -> int:
    """Ensure value is strictly a whole integer (rejecting booleans and floats)."""
    if isinstance(value, bool) or not isinstance(value, int):
        raise ValueError("Value must be a whole number.")
    return value


class EventCreateRequest(BaseModel):
    """Payload for creating a new event."""

    event_code: str = Field(..., min_length=1, max_length=50)
    name: str = Field(..., min_length=1, max_length=200)
    venue: str = Field(..., min_length=1, max_length=200)
    category: str = Field(..., min_length=1, max_length=50)
    start_time: datetime
    ticket_price: float = Field(..., ge=0)
    available_seats: int = Field(..., ge=1)

    @field_validator("event_code")
    @classmethod
    def normalize_event_code(cls, value: str) -> str:
        """Trim and uppercase event_code for consistent uniqueness checks."""
        return _strip_non_empty(value, "event_code").upper()

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        """Trim and validate name."""
        return _strip_non_empty(value, "name")

    @field_validator("venue")
    @classmethod
    def validate_venue(cls, value: str) -> str:
        """Trim and validate venue."""
        return _strip_non_empty(value, "venue")

    @field_validator("category")
    @classmethod
    def normalize_category(cls, value: str) -> str:
        """Trim and lowercase category."""
        return _strip_non_empty(value, "category").lower()

    @field_validator("start_time")
    @classmethod
    def ensure_utc_start_time(cls, value: datetime) -> datetime:
        """Normalize start_time to UTC."""
        return _normalize_utc(value)

    @field_validator("available_seats", mode="before")
    @classmethod
    def validate_whole_seats(cls, value: Any) -> int:
        """Reject non-integer seat counts such as floats or booleans."""
        return _ensure_whole_int(value)


class EventUpdateRequest(BaseModel):
    """Payload for updating an existing event."""

    event_code: str | None = Field(default=None, min_length=1, max_length=50)
    name: str | None = Field(default=None, min_length=1, max_length=200)
    venue: str | None = Field(default=None, min_length=1, max_length=200)
    category: str | None = Field(default=None, min_length=1, max_length=50)
    start_time: datetime | None = None
    ticket_price: float | None = Field(default=None, ge=0)
    available_seats: int | None = Field(default=None, ge=0)

    @field_validator("event_code")
    @classmethod
    def normalize_event_code(cls, value: str | None) -> str | None:
        """Trim and uppercase event_code when provided."""
        if value is None:
            return None
        return _strip_non_empty(value, "event_code").upper()

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str | None) -> str | None:
        """Trim and validate name when provided."""
        if value is None:
            return None
        return _strip_non_empty(value, "name")

    @field_validator("venue")
    @classmethod
    def validate_venue(cls, value: str | None) -> str | None:
        """Trim and validate venue when provided."""
        if value is None:
            return None
        return _strip_non_empty(value, "venue")

    @field_validator("category")
    @classmethod
    def normalize_category(cls, value: str | None) -> str | None:
        """Trim and lowercase category when provided."""
        if value is None:
            return None
        return _strip_non_empty(value, "category").lower()

    @field_validator("start_time")
    @classmethod
    def ensure_utc_start_time(cls, value: datetime | None) -> datetime | None:
        """Normalize start_time to UTC when provided."""
        if value is None:
            return None
        return _normalize_utc(value)

    @field_validator("available_seats", mode="before")
    @classmethod
    def validate_whole_seats(cls, value: Any) -> int | None:
        """Reject non-integer seat counts when provided."""
        if value is None:
            return None
        return _ensure_whole_int(value)


class EventResponse(BaseModel):
    """Public representation of an event returned by API endpoints."""

    id: str
    event_code: str
    name: str
    venue: str
    category: str
    start_time: datetime
    ticket_price: float
    available_seats: int
