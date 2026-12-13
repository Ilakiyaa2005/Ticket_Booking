from datetime import datetime, timezone
from typing import Any

from bson import ObjectId
from pymongo import DESCENDING
from pymongo.database import Database
from pymongo.errors import DuplicateKeyError


class DuplicateEmailError(Exception):
    """Raised when attempting to register with an already-existing email."""


class UserRepository:
    """MongoDB persistence operations for users."""

    def __init__(self, db: Database) -> None:
        """Initialize the repository with a MongoDB database handle."""
        self._collection = db["users"]

    def create_user(
        self,
        name: str,
        email: str,
        password_hash: str,
        role: str = "user",
    ) -> dict[str, Any]:
        """Insert a new user document and return the stored record."""
        document: dict[str, Any] = {
            "name": name,
            "email": email,
            "password_hash": password_hash,
            "role": role,
            "created_at": datetime.now(timezone.utc),
        }
        try:
            result = self._collection.insert_one(document)
        except DuplicateKeyError as exc:
            raise DuplicateEmailError("An account with this email already exists.") from exc

        document["_id"] = result.inserted_id
        return document

    def find_by_email(self, email: str) -> dict[str, Any] | None:
        """Find a user document by normalized email address."""
        return self._collection.find_one({"email": email})

    def find_by_id(self, user_id: str) -> dict[str, Any] | None:
        """Find a user document by string ObjectId."""
        if not ObjectId.is_valid(user_id):
            return None
        return self._collection.find_one({"_id": ObjectId(user_id)})

    def list_customers(self) -> list[dict[str, Any]]:
        """List customer accounts without credential fields, newest first."""
        projection = {
            "name": 1,
            "email": 1,
            "role": 1,
            "created_at": 1,
        }
        return list(
            self._collection.find({"role": "user"}, projection).sort(
                "created_at", DESCENDING
            )
        )
