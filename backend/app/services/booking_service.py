from datetime import datetime, timezone
from typing import Any

from app.models.booking import AddSeatsRequest, BookingResponse, BookTicketsRequest
from app.models.event import EventResponse
from app.models.validators import normalize_utc
from app.repositories.booking_repository import BookingNotFoundError, BookingRepository
from app.repositories.event_repository import EventNotFoundError, EventRepository
from app.services.event_service import _to_event_response


class PastEventBookingError(Exception):
    """Raised when attempting to book an event that has already started."""


class InsufficientSeatsError(Exception):
    """Raised when requested tickets exceed available seats."""


class BookingForbiddenError(Exception):
    """Raised when a user tries to cancel another user's booking."""


class BookingAlreadyCancelledError(Exception):
    """Raised when attempting to cancel an already cancelled booking."""


class CancellationWindowClosedError(Exception):
    """Raised when attempting to cancel after the event has started."""


def booking_to_response(document: dict[str, Any]) -> BookingResponse:
    """Map a MongoDB booking document to BookingResponse."""
    cancelled_at = document.get("cancelled_at")
    return BookingResponse(
        id=str(document["_id"]),
        user_id=document["user_id"],
        event_id=document["event_id"],
        event_code=document["event_code"],
        event_name=document["event_name"],
        venue=document["venue"],
        event_start_time=normalize_utc(document["event_start_time"]),
        tickets=int(document["tickets"]),
        attendees=document.get("attendees", []),
        ticket_price=float(document["ticket_price"]),
        total_price=float(document["total_price"]),
        booked_at=normalize_utc(document["booked_at"]),
        status=document["status"],
        cancelled_at=normalize_utc(cancelled_at) if cancelled_at is not None else None,
    )


class BookingService:
    """Business logic for booking tickets, adding seats, and cancelling bookings."""

    def __init__(
        self,
        booking_repository: BookingRepository,
        event_repository: EventRepository,
    ) -> None:
        """Initialize BookingService with booking and event repositories."""
        self._booking_repository = booking_repository
        self._event_repository = event_repository

    def book_tickets(
        self,
        event_id: str,
        user_id: str,
        payload: BookTicketsRequest,
    ) -> BookingResponse:
        """Atomically reserve seats and persist a booking record with price snapshot."""
        existing_event = self._event_repository.find_by_id(event_id)
        if existing_event is None:
            raise EventNotFoundError("Event not found.")

        now_utc = datetime.now(timezone.utc)
        updated_event = self._event_repository.decrement_seats_if_available(
            event_id,
            payload.tickets,
            now_utc,
        )
        if updated_event is None:
            current = self._event_repository.find_by_id(event_id)
            if current is None:
                raise EventNotFoundError("Event not found.")
            if normalize_utc(current["start_time"]) <= now_utc:
                raise PastEventBookingError(
                    "Cannot book tickets for an event that has already started."
                )
            raise InsufficientSeatsError(
                f"Only {int(current['available_seats'])} seats available."
            )

        unit_price = float(updated_event["ticket_price"])
        total_price = round(unit_price * payload.tickets, 2)
        booking_doc = {
            "user_id": user_id,
            "event_id": event_id,
            "event_code": updated_event["event_code"],
            "event_name": updated_event["name"],
            "venue": updated_event["venue"],
            "event_start_time": normalize_utc(updated_event["start_time"]),
            "tickets": payload.tickets,
            "attendees": [attendee.model_dump() for attendee in payload.attendees],
            "ticket_price": unit_price,
            "total_price": total_price,
            "booked_at": now_utc,
            "status": "confirmed",
            "cancelled_at": None,
        }

        try:
            created = self._booking_repository.create_booking(booking_doc)
        except Exception:
            # Compensating action: restore decremented seats if booking insert fails.
            self._event_repository.increment_seats(event_id, payload.tickets)
            raise

        return booking_to_response(created)

    def add_seats(self, event_id: str, payload: AddSeatsRequest) -> EventResponse:
        """Atomically add seats to an upcoming or existing event."""
        updated = self._event_repository.increment_seats(event_id, payload.seats)
        if updated is None:
            raise EventNotFoundError("Event not found.")
        return _to_event_response(updated)

    def list_my_bookings(self, user_id: str) -> list[BookingResponse]:
        """Return all bookings belonging to the authenticated user."""
        docs = self._booking_repository.list_by_user(user_id)
        return [booking_to_response(doc) for doc in docs]

    def cancel_booking(self, booking_id: str, user_id: str) -> BookingResponse:
        """Cancel a confirmed booking once before event start and restore its seats."""
        booking = self._booking_repository.find_by_id(booking_id)
        if booking is None:
            raise BookingNotFoundError("Booking not found.")
        if booking["user_id"] != user_id:
            raise BookingForbiddenError("You can only cancel your own bookings.")
        if booking["status"] != "confirmed":
            raise BookingAlreadyCancelledError("Booking is already cancelled.")

        live_event = self._event_repository.find_by_id(booking["event_id"])
        event_start = (
            live_event["start_time"]
            if live_event is not None
            else booking["event_start_time"]
        )
        now_utc = datetime.now(timezone.utc)
        if normalize_utc(event_start) <= now_utc:
            raise CancellationWindowClosedError(
                "Cannot cancel a booking after the event has started."
            )

        cancelled = self._booking_repository.cancel_confirmed_booking(
            booking_id,
            user_id,
            now_utc,
        )
        if cancelled is None:
            # Another concurrent request already transitioned this booking to cancelled.
            raise BookingAlreadyCancelledError("Booking is already cancelled.")

        self._event_repository.increment_seats(
            booking["event_id"],
            int(booking["tickets"]),
        )
        return booking_to_response(cancelled)
