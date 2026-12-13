from datetime import datetime

from pydantic import BaseModel, EmailStr, Field

from app.models.booking import BookingResponse


class AdminUserBookingsResponse(BaseModel):
    """A customer account and all booking records visible to administrators."""

    id: str
    name: str
    email: EmailStr
    role: str
    created_at: datetime | None = None
    bookings: list[BookingResponse] = Field(default_factory=list)
