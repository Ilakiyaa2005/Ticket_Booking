from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from pymongo.database import Database

from app.core.database import get_db
from app.core.dependencies import get_current_user, require_admin
from app.models.booking import AddSeatsRequest, BookingResponse, BookTicketsRequest
from app.models.event import EventResponse
from app.repositories.booking_repository import BookingNotFoundError, BookingRepository
from app.repositories.event_repository import EventNotFoundError, EventRepository
from app.services.booking_service import (
    BookingAlreadyCancelledError,
    BookingForbiddenError,
    BookingService,
    CancellationWindowClosedError,
    InsufficientSeatsError,
    PastEventBookingError,
)

router = APIRouter(prefix="/api", tags=["bookings"])


def get_booking_service(db: Database = Depends(get_db)) -> BookingService:
    """Construct a BookingService wired to booking and event repositories."""
    return BookingService(BookingRepository(db), EventRepository(db))


@router.post(
    "/events/{event_id}/book",
    response_model=BookingResponse,
    status_code=status.HTTP_201_CREATED,
)
def book_tickets(
    event_id: str,
    payload: BookTicketsRequest,
    current_user: dict[str, Any] = Depends(get_current_user),
    booking_service: BookingService = Depends(get_booking_service),
) -> BookingResponse:
    """Book tickets for an upcoming event."""
    try:
        return booking_service.book_tickets(event_id, current_user["id"], payload)
    except EventNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    except PastEventBookingError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc
    except InsufficientSeatsError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc


@router.post(
    "/events/{event_id}/add-seats",
    response_model=EventResponse,
    status_code=status.HTTP_200_OK,
)
def add_seats(
    event_id: str,
    payload: AddSeatsRequest,
    _: dict[str, Any] = Depends(require_admin),
    booking_service: BookingService = Depends(get_booking_service),
) -> EventResponse:
    """Add seats to an event (Admin only)."""
    try:
        return booking_service.add_seats(event_id, payload)
    except EventNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc


@router.get(
    "/bookings/me",
    response_model=list[BookingResponse],
    status_code=status.HTTP_200_OK,
)
def list_my_bookings(
    current_user: dict[str, Any] = Depends(get_current_user),
    booking_service: BookingService = Depends(get_booking_service),
) -> list[BookingResponse]:
    """List bookings made by the logged-in user."""
    return booking_service.list_my_bookings(current_user["id"])


@router.post(
    "/bookings/{booking_id}/cancel",
    response_model=BookingResponse,
    status_code=status.HTTP_200_OK,
)
def cancel_booking(
    booking_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
    booking_service: BookingService = Depends(get_booking_service),
) -> BookingResponse:
    """Cancel a confirmed booking once before the event starts."""
    try:
        return booking_service.cancel_booking(booking_id, current_user["id"])
    except BookingNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    except BookingForbiddenError as exc:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=str(exc),
        ) from exc
    except CancellationWindowClosedError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc
    except BookingAlreadyCancelledError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc
