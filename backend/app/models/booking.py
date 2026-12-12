from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field, field_validator

from app.models.validators import ensure_whole_int


class BookTicketsRequest(BaseModel):
    """Payload for booking tickets for an event."""

    tickets: int = Field(..., ge=1)

    @field_validator("tickets", mode="before")
    @classmethod
    def validate_whole_tickets(cls, value: Any) -> int:
        """Reject non-integer ticket counts such as floats or booleans."""
        return ensure_whole_int(value)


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
    ticket_price: float
    total_price: float
    booked_at: datetime
    status: Literal["confirmed", "cancelled"]
    cancelled_at: datetime | None = None
