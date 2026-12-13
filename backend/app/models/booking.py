from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field, field_validator, model_validator

from app.models.validators import ensure_whole_int, strip_non_empty


class BookingAttendee(BaseModel):
    """Name recorded for one ticket holder."""

    name: str = Field(..., min_length=1, max_length=100)

    @field_validator("name")
    @classmethod
    def normalize_name(cls, value: str) -> str:
        """Trim surrounding whitespace and reject blank attendee names."""
        return strip_non_empty(value, "name")


class BookTicketsRequest(BaseModel):
    """Payload for booking tickets for an event."""

    tickets: int = Field(..., ge=1)
    attendees: list[BookingAttendee] = Field(default_factory=list)

    @field_validator("tickets", mode="before")
    @classmethod
    def validate_whole_tickets(cls, value: Any) -> int:
        """Reject non-integer ticket counts such as floats or booleans."""
        return ensure_whole_int(value)

    @model_validator(mode="after")
    def validate_attendee_count(self) -> "BookTicketsRequest":
        """When attendee names are provided, require one name per ticket."""
        if self.attendees and len(self.attendees) != self.tickets:
            raise ValueError("Provide one attendee name for each ticket.")
        return self


class AddSeatsRequest(BaseModel):
    """Payload for adding seats to an existing event."""

    seats: int = Field(..., ge=1)

    @field_validator("seats", mode="before")
    @classmethod
    def validate_whole_seats(cls, value: Any) -> int:
        """Reject non-integer seat counts such as floats or booleans."""
        return ensure_whole_int(value)


class BookingResponse(BaseModel):
    """Public representation of a ticket booking record."""

    id: str
    user_id: str
    event_id: str
    event_code: str
    event_name: str
    venue: str
    event_start_time: datetime
    tickets: int
    attendees: list[BookingAttendee] = Field(default_factory=list)
    ticket_price: float
    total_price: float
    booked_at: datetime
    status: Literal["confirmed", "cancelled"]
    cancelled_at: datetime | None = None
