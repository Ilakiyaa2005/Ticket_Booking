from datetime import timedelta

import pytest
from fastapi import HTTPException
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


def test_register_duplicate_email_is_rejected(
    client: TestClient,
    test_db: Database,
) -> None:
    """POST /api/auth/register should reject duplicate emails (case-insensitively) with 409."""
    first_payload = {
        "name": "Aarav Sharma",
        "email": "aarav@example.com",
        "password": "StrongPassword123!",
    }
    second_payload = {
        "name": "Another Aarav",
        "email": "Aarav@Example.COM",
        "password": "AnotherPassword123!",
    }

    first_response = client.post("/api/auth/register", json=first_payload)
    assert first_response.status_code == 201

    duplicate_response = client.post("/api/auth/register", json=second_payload)

    assert duplicate_response.status_code == 409
    assert "already exists" in duplicate_response.json()["detail"].lower()
    assert test_db["users"].count_documents({}) == 1


def test_register_ignores_admin_role_in_payload(
    client: TestClient,
    test_db: Database,
) -> None:
    """Public registration must always assign 'user' role even if 'admin' is requested."""
    payload = {
        "name": "Sneha Nair",
        "email": "sneha@example.com",
        "password": "StrongPassword123!",
        "role": "admin",
    }

    response = client.post("/api/auth/register", json=payload)

    assert response.status_code == 201
    assert response.json()["role"] == "user"
    stored = test_db["users"].find_one({"email": "sneha@example.com"})
    assert stored is not None
    assert stored["role"] == "user"


def test_login_returns_jwt_for_valid_credentials(client: TestClient) -> None:
    """POST /api/auth/login should return a signed JWT and user details for valid credentials."""
    from app.core.security import decode_access_token

    client.post(
        "/api/auth/register",
        json={
            "name": "Rohan Verma",
            "email": "rohan@example.com",
            "password": "StrongPassword123!",
        },
    )

    response = client.post(
        "/api/auth/login",
        json={"email": "Rohan@Example.com", "password": "StrongPassword123!"},
    )

    assert response.status_code == 200
    data = response.json()
    assert data["token_type"] == "bearer"
    assert isinstance(data["access_token"], str) and len(data["access_token"]) > 20
    assert data["user"]["email"] == "rohan@example.com"
    assert data["user"]["role"] == "user"

    claims = decode_access_token(data["access_token"])
    assert claims["sub"] == data["user"]["id"]
    assert claims["role"] == "user"


def test_login_rejects_invalid_credentials(client: TestClient) -> None:
    """POST /api/auth/login should reject wrong password or unknown email with 401."""
    client.post(
        "/api/auth/register",
        json={
            "name": "Rohan Verma",
            "email": "rohan@example.com",
            "password": "StrongPassword123!",
        },
    )

    wrong_password = client.post(
        "/api/auth/login",
        json={"email": "rohan@example.com", "password": "WrongPassword!"},
    )
    assert wrong_password.status_code == 401

    unknown_email = client.post(
        "/api/auth/login",
        json={"email": "nobody@example.com", "password": "StrongPassword123!"},
    )
    assert unknown_email.status_code == 401


def test_auth_me_requires_valid_jwt(client: TestClient) -> None:
    """GET /api/auth/me should enforce valid non-expired Bearer JWT authentication."""
    from app.core.security import create_access_token

    reg = client.post(
        "/api/auth/register",
        json={
            "name": "Meera Iyer",
            "email": "meera@example.com",
            "password": "StrongPassword123!",
        },
    )
    user_id = reg.json()["id"]

    # Missing token
    assert client.get("/api/auth/me").status_code == 401

    # Invalid token
    assert (
        client.get(
            "/api/auth/me",
            headers={"Authorization": "Bearer invalid.token.value"},
        ).status_code
        == 401
    )

    # Expired token
    expired_token = create_access_token(
        subject=user_id,
        role="user",
        expires_delta=timedelta(minutes=-5),
    )
    assert (
        client.get(
            "/api/auth/me",
            headers={"Authorization": f"Bearer {expired_token}"},
        ).status_code
        == 401
    )

    # Valid token from login
    login = client.post(
        "/api/auth/login",
        json={"email": "meera@example.com", "password": "StrongPassword123!"},
    )
    token = login.json()["access_token"]
    me_response = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert me_response.status_code == 200
    assert me_response.json()["email"] == "meera@example.com"
    assert me_response.json()["role"] == "user"


def test_seed_admin_creates_admin_idempotently_and_allows_login(
    client: TestClient,
    test_db: Database,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """seed_admin should create an admin user from settings once and allow admin login."""
    from app.core.config import get_settings
    from scripts.seed_admin import seed_admin

    monkeypatch.setenv("ADMIN_NAME", "Platform Admin")
    monkeypatch.setenv("ADMIN_EMAIL", "admin-test@example.com")
    monkeypatch.setenv("ADMIN_PASSWORD", "AdminSecretPass123!")
    get_settings.cache_clear()

    try:
        seed_admin(test_db)
        seed_admin(test_db)

        admins = list(test_db["users"].find({"email": "admin-test@example.com"}))
        assert len(admins) == 1
        assert admins[0]["role"] == "admin"
        assert admins[0]["password_hash"].startswith("$argon2")

        login = client.post(
            "/api/auth/login",
            json={"email": "admin-test@example.com", "password": "AdminSecretPass123!"},
        )
        assert login.status_code == 200
        assert login.json()["user"]["role"] == "admin"
    finally:
        get_settings.cache_clear()


def test_require_admin_allows_admin_and_rejects_standard_user() -> None:
    """require_admin dependency must allow 'admin' role and raise 403 for 'user' role."""
    from app.core.dependencies import require_admin

    admin_user = {"id": "1", "name": "Admin", "email": "a@example.com", "role": "admin"}
    normal_user = {"id": "2", "name": "User", "email": "u@example.com", "role": "user"}

    assert require_admin(admin_user) == admin_user

    with pytest.raises(HTTPException) as exc_info:
        require_admin(normal_user)
    assert exc_info.value.status_code == 403
