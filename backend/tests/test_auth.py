from fastapi.testclient import TestClient
from pymongo.database import Database


def test_register_user_creates_account_with_hashed_password(
    client: TestClient,
    test_db: Database,
) -> None:
    """POST /api/auth/register should create a standard user with an Argon2 password hash."""
    payload = {
        "name": "Aarav Sharma",
        "email": "aarav@example.com",
        "password": "StrongPassword123!",
    }

    response = client.post("/api/auth/register", json=payload)

    assert response.status_code == 201
    data = response.json()
    assert isinstance(data["id"], str) and data["id"]
    assert data["name"] == "Aarav Sharma"
    assert data["email"] == "aarav@example.com"
    assert data["role"] == "user"
    assert "password" not in data
    assert "password_hash" not in data

    stored_user = test_db["users"].find_one({"email": "aarav@example.com"})
    assert stored_user is not None
    assert stored_user["role"] == "user"
    assert stored_user["password_hash"] != "StrongPassword123!"
    assert stored_user["password_hash"].startswith("$argon2")
