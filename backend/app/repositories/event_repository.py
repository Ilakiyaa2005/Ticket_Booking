import re
from datetime import datetime, timezone
from typing import Any

from bson import ObjectId
from pymongo import ASCENDING, ReturnDocument
from pymongo.database import Database
from pymongo.errors import DuplicateKeyError


class DuplicateEventCodeError(Exception):
    """Raised when an event_code collides with an existing event."""


class EventNotFoundError(Exception):
    """Raised when a requested event does not exist."""


CATEGORY_SEARCH_KEYWORDS = {
    "concert": "concert",
    "concerts": "concert",
    "music": "concert",
    "acoustic": "concert",
    "conference": "conference",
    "conferences": "conference",
    "summit": "conference",
    "summits": "conference",
    "sports": "sports",
    "sport": "sports",
    "football": "sports",
    "soccer": "sports",
    "kabaddi": "sports",
    "theatre": "theatre",
    "theatres": "theatre",
    "theater": "theatre",
    "theaters": "theatre",
    "drama": "theatre",
    "play": "theatre",
    "plays": "theatre",
}


class EventRepository:
    """MongoDB persistence operations for events."""

    def __init__(self, db: Database) -> None:
        """Initialize the repository with a MongoDB database handle."""
        self._collection = db["events"]

    def create_event(self, event_data: dict[str, Any]) -> dict[str, Any]:
        """Insert a new event document, enforcing unique event_code."""
        document = {
            **event_data,
            "created_at": datetime.now(timezone.utc),
        }
        try:
            result = self._collection.insert_one(document)
        except DuplicateKeyError as exc:
            raise DuplicateEventCodeError(
                f"An event with code '{event_data['event_code']}' already exists."
            ) from exc

        document["_id"] = result.inserted_id
        return document

    def list_upcoming(self, now_utc: datetime) -> list[dict[str, Any]]:
        """Return all events with start_time strictly in the future, ordered soonest first."""
        cursor = self._collection.find({"start_time": {"$gt": now_utc}}).sort(
            "start_time", ASCENDING
        )
        return list(cursor)

    def search_upcoming(
        self,
        now_utc: datetime,
        *,
        name: str | None = None,
        venue: str | None = None,
        category: str | None = None,
        start_date: datetime | None = None,
        end_date: datetime | None = None,
        min_price: float | None = None,
        max_price: float | None = None,
    ) -> list[dict[str, Any]]:
        """Search upcoming events using optional name, venue, category, date, and price filters."""
        start_time_filter: dict[str, Any] = {"$gt": now_utc}
        if start_date is not None:
            start_time_filter["$gte"] = start_date
        if end_date is not None:
            start_time_filter["$lte"] = end_date

        query: dict[str, Any] = {"start_time": start_time_filter}

        if name and name.strip():
            term = name.strip()
            pattern = {"$regex": re.escape(term), "$options": "i"}
            category_keyword = CATEGORY_SEARCH_KEYWORDS.get(term.casefold())
            query["$or"] = [
                {"name": pattern},
                {"event_code": pattern},
                {
                    "category": category_keyword
                    if category_keyword is not None
                    else pattern
                },
            ]
        if venue and venue.strip():
            query["venue"] = {"$regex": re.escape(venue.strip()), "$options": "i"}
        if category and category.strip():
            query["category"] = category.strip().lower()

        if min_price is not None or max_price is not None:
            price_filter: dict[str, Any] = {}
            if min_price is not None:
                price_filter["$gte"] = min_price
            if max_price is not None:
                price_filter["$lte"] = max_price
            query["ticket_price"] = price_filter

        return list(self._collection.find(query).sort("start_time", ASCENDING))

    def find_by_id(self, event_id: str) -> dict[str, Any] | None:
        """Find a single event document by string ObjectId."""
        if not ObjectId.is_valid(event_id):
            return None
        return self._collection.find_one({"_id": ObjectId(event_id)})

    def update_event(self, event_id: str, updates: dict[str, Any]) -> dict[str, Any]:
        """Update an existing event document and return the updated record."""
        if not ObjectId.is_valid(event_id):
            raise EventNotFoundError("Event not found.")

        object_id = ObjectId(event_id)
        if not updates:
            existing = self._collection.find_one({"_id": object_id})
            if existing is None:
                raise EventNotFoundError("Event not found.")
            return existing

        try:
            updated = self._collection.find_one_and_update(
                {"_id": object_id},
                {"$set": {**updates, "updated_at": datetime.now(timezone.utc)}},
                return_document=ReturnDocument.AFTER,
            )
        except DuplicateKeyError as exc:
            code = updates.get("event_code", "")
            raise DuplicateEventCodeError(
                f"An event with code '{code}' already exists."
            ) from exc

        if updated is None:
            raise EventNotFoundError("Event not found.")
        return updated

    def delete_event(self, event_id: str) -> bool:
        """Delete an event document by ID, returning True if deleted."""
        if not ObjectId.is_valid(event_id):
            return False
        result = self._collection.delete_one({"_id": ObjectId(event_id)})
        return result.deleted_count > 0

    def decrement_seats_if_available(
        self,
        event_id: str,
        tickets: int,
        now_utc: datetime,
    ) -> dict[str, Any] | None:
        """Atomically decrement seats only if event is upcoming and has enough seats."""
        if not ObjectId.is_valid(event_id):
            return None
        return self._collection.find_one_and_update(
            {
                "_id": ObjectId(event_id),
                "start_time": {"$gt": now_utc},
                "available_seats": {"$gte": tickets},
            },
            {"$inc": {"available_seats": -tickets}},
            return_document=ReturnDocument.AFTER,
        )

    def increment_seats(self, event_id: str, seats: int) -> dict[str, Any] | None:
        """Atomically add seats to an event and return the updated event document."""
        if not ObjectId.is_valid(event_id):
            return None
        return self._collection.find_one_and_update(
            {"_id": ObjectId(event_id)},
            {"$inc": {"available_seats": seats}},
            return_document=ReturnDocument.AFTER,
        )
