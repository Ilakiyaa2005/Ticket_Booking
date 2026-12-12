from functools import lru_cache

from pymongo import MongoClient
from pymongo.database import Database

from app.core.config import get_settings


@lru_cache(maxsize=4)
def _get_cached_client(mongo_uri: str) -> MongoClient:
    """Reuse a PyMongo client connection pool per MongoDB URI."""
    return MongoClient(
        mongo_uri,
        serverSelectionTimeoutMS=3000,
        connectTimeoutMS=3000,
        tz_aware=True,
    )


def get_mongo_client() -> MongoClient:
    """Return a PyMongo client configured from application settings."""
    settings = get_settings()
    return _get_cached_client(settings.mongo_uri)


def get_database() -> Database:
    """Return the configured MongoDB database instance."""
    settings = get_settings()
    return get_mongo_client()[settings.mongo_db_name]


def ensure_indexes(db: Database) -> None:
    """Create required unique and query indexes idempotently."""
    db["users"].create_index("email", unique=True)
    db["events"].create_index("event_code", unique=True)
    db["events"].create_index("start_time")
    db["bookings"].create_index([("user_id", 1), ("booked_at", -1)])
    db["bookings"].create_index("event_id")


def get_db() -> Database:
    """FastAPI dependency returning the active database instance."""
    return get_database()


def ping_database() -> bool:
    """Verify MongoDB connectivity using the ping command."""
    get_mongo_client().admin.command("ping")
    return True
