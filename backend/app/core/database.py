from pymongo import MongoClient
from pymongo.database import Database

from app.core.config import get_settings


def get_mongo_client() -> MongoClient:
    """Create a PyMongo client configured from application settings."""
    settings = get_settings()
    return MongoClient(settings.mongo_uri, serverSelectionTimeoutMS=2000)


def get_database() -> Database:
    """Return the configured MongoDB database instance."""
    settings = get_settings()
    return get_mongo_client()[settings.mongo_db_name]


def ping_database() -> bool:
    """Verify MongoDB connectivity using the ping command."""
    client = get_mongo_client()
    try:
        client.admin.command("ping")
        return True
    finally:
        client.close()
