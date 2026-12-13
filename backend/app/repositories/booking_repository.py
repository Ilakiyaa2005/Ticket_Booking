from datetime import datetime
from typing import Any

from bson import ObjectId
from pymongo import DESCENDING, ReturnDocument
from pymongo.database import Database


class BookingNotFoundError(Exception):
    """Raised when a requested booking does not exist."""


class BookingRepository:
    """MongoDB persistence operations for bookings."""

    def __init__(self, db: Database) -> None:
        """Initialize the repository with a MongoDB database handle."""
        self._collection = db["bookings"]

    def create_booking(self, booking_data: dict[str, Any]) -> dict[str, Any]:
        """Insert a new booking document and return the stored record."""
        document = dict(booking_data)
        result = self._collection.insert_one(document)
        document["_id"] = result.inserted_id
        return document

    def find_by_id(self, booking_id: str) -> dict[str, Any] | None:
        """Find a booking document by string ObjectId."""
        if not ObjectId.is_valid(booking_id):
            return None
        return self._collection.find_one({"_id": ObjectId(booking_id)})

    def list_by_user(self, user_id: str) -> list[dict[str, Any]]:
        """List all bookings made by a user, newest first."""
        return list(
            self._collection.find({"user_id": user_id}).sort("booked_at", DESCENDING)
        )

    def list_all(self) -> list[dict[str, Any]]:
        """List all booking records, newest first."""
        return list(self._collection.find({}).sort("booked_at", DESCENDING))

    def cancel_confirmed_booking(
        self,
        booking_id: str,
        user_id: str,
        cancelled_at: datetime,
    ) -> dict[str, Any] | None:
        """Atomically transition a confirmed booking to cancelled for its owner."""
        if not ObjectId.is_valid(booking_id):
            return None
        return self._collection.find_one_and_update(
            {
                "_id": ObjectId(booking_id),
                "user_id": user_id,
                "status": "confirmed",
            },
            {
                "$set": {
                    "status": "cancelled",
                    "cancelled_at": cancelled_at,
                }
            },
            return_document=ReturnDocument.AFTER,
        )
