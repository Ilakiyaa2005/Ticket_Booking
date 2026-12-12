from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pymongo.database import Database

from app.core.database import get_db
from app.core.dependencies import get_current_user, require_admin
from app.models.event import EventCreateRequest, EventResponse, EventUpdateRequest
from app.repositories.event_repository import (
    DuplicateEventCodeError,
    EventNotFoundError,
    EventRepository,
)
from app.services.event_service import EventService, InvalidSearchFilterError

router = APIRouter(prefix="/api/events", tags=["events"])


def get_event_service(db: Database = Depends(get_db)) -> EventService:
    """Construct an EventService wired to the current database."""
    return EventService(EventRepository(db))


@router.post(
    "",
    response_model=EventResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_event(
    payload: EventCreateRequest,
    _: dict[str, Any] = Depends(require_admin),
    event_service: EventService = Depends(get_event_service),
) -> EventResponse:
    """Create a new event (Admin only)."""
    try:
        return event_service.create_event(payload)
    except DuplicateEventCodeError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc


@router.get(
    "",
    response_model=list[EventResponse],
    status_code=status.HTTP_200_OK,
)
def list_upcoming_events(
    _: dict[str, Any] = Depends(get_current_user),
    event_service: EventService = Depends(get_event_service),
) -> list[EventResponse]:
    """List all upcoming events (Protected)."""
    return event_service.list_upcoming_events()


@router.get(
    "/search",
    response_model=list[EventResponse],
    status_code=status.HTTP_200_OK,
)
def search_events(
    name: str | None = None,
    venue: str | None = None,
    category: str | None = None,
    start_date: str | None = None,
    end_date: str | None = None,
    min_price: float | None = Query(default=None, ge=0),
    max_price: float | None = Query(default=None, ge=0),
    _: dict[str, Any] = Depends(get_current_user),
    event_service: EventService = Depends(get_event_service),
) -> list[EventResponse]:
    """Search upcoming events by name, venue, category, date range, or price range."""
    try:
        return event_service.search_events(
            name=name,
            venue=venue,
            category=category,
            start_date=start_date,
            end_date=end_date,
            min_price=min_price,
            max_price=max_price,
        )
    except InvalidSearchFilterError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc


@router.get(
    "/{event_id}",
    response_model=EventResponse,
    status_code=status.HTTP_200_OK,
)
def get_event(
    event_id: str,
    _: dict[str, Any] = Depends(get_current_user),
    event_service: EventService = Depends(get_event_service),
) -> EventResponse:
    """Get a single event by ID (Protected)."""
    try:
        return event_service.get_event(event_id)
    except EventNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc


@router.put(
    "/{event_id}",
    response_model=EventResponse,
    status_code=status.HTTP_200_OK,
)
def update_event(
    event_id: str,
    payload: EventUpdateRequest,
    _: dict[str, Any] = Depends(require_admin),
    event_service: EventService = Depends(get_event_service),
) -> EventResponse:
    """Update an event's details (Admin only)."""
    try:
        return event_service.update_event(event_id, payload)
    except DuplicateEventCodeError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc
    except EventNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc


@router.delete(
    "/{event_id}",
    status_code=status.HTTP_200_OK,
)
def delete_event(
    event_id: str,
    _: dict[str, Any] = Depends(require_admin),
    event_service: EventService = Depends(get_event_service),
) -> dict[str, str]:
    """Delete an event (Admin only)."""
    try:
        event_service.delete_event(event_id)
        return {"message": "Event deleted successfully."}
    except EventNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
