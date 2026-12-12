import os
from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from pymongo import MongoClient
from pymongo.database import Database

from app.core.config import get_settings
from app.main import app


@pytest.fixture(scope="session")
def test_db_name() -> Generator[str, None, None]:
    """Point application settings to a dedicated test database for the test session."""
    original_db_name = os.environ.get("MONGO_DB_NAME")
    settings = get_settings()
    prod_db = settings.mongo_db_name
    dedicated_test_db = settings.mongo_test_db_name
    if dedicated_test_db == prod_db:
        dedicated_test_db = f"{prod_db}_test"

    os.environ["MONGO_DB_NAME"] = dedicated_test_db
    get_settings.cache_clear()
    try:
        yield dedicated_test_db
    finally:
        if original_db_name is None:
            os.environ.pop("MONGO_DB_NAME", None)
        else:
            os.environ["MONGO_DB_NAME"] = original_db_name
        get_settings.cache_clear()


@pytest.fixture(scope="session")
def mongo_client(test_db_name: str) -> Generator[MongoClient, None, None]:
    """Provide a session-scoped PyMongo client connected to the configured cluster."""
    settings = get_settings()
    client = MongoClient(
        settings.mongo_uri,
        serverSelectionTimeoutMS=3000,
        connectTimeoutMS=3000,
    )
    try:
        yield client
    finally:
        client.close()


@pytest.fixture()
def test_db(
    mongo_client: MongoClient,
    test_db_name: str,
) -> Generator[Database, None, None]:
    """Provide a clean test database per test without touching production data."""
    db = mongo_client[test_db_name]
    for collection_name in ("users", "events", "bookings"):
        db[collection_name].delete_many({})
    yield db
    for collection_name in ("users", "events", "bookings"):
        db[collection_name].delete_many({})


@pytest.fixture()
def client(test_db: Database) -> Generator[TestClient, None, None]:
    """Provide a FastAPI TestClient configured against a clean test database."""
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture()
def user_headers(client: TestClient, test_db: Database) -> dict[str, str]:
    """Register and log in a standard user, returning Bearer auth headers."""
    client.post(
        "/api/auth/register",
        json={
            "name": "Priya Menon",
            "email": "priya@example.com",
            "password": "StrongPassword123!",
        },
    )
    login_res = client.post(
        "/api/auth/login",
        json={"email": "priya@example.com", "password": "StrongPassword123!"},
    )
    token = login_res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture()
def admin_headers(client: TestClient, test_db: Database) -> dict[str, str]:
    """Seed the admin account and log in, returning Bearer auth headers."""
    from app.core.config import get_settings
    from scripts.seed_admin import seed_admin

    seed_admin(test_db)
    settings = get_settings()
    login_res = client.post(
        "/api/auth/login",
        json={
            "email": settings.admin_email.strip().lower(),
            "password": settings.admin_password,
        },
    )
    token = login_res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}
