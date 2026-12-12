from typing import Any

from app.core.security import create_access_token, hash_password, verify_password
from app.models.user import (
    TokenResponse,
    UserLoginRequest,
    UserRegisterRequest,
    UserResponse,
)
from app.repositories.user_repository import UserRepository


class InvalidCredentialsError(Exception):
    """Raised when login email or password is invalid."""


def _to_user_response(document: dict[str, Any]) -> UserResponse:
    """Map a MongoDB user document to a public UserResponse model."""
    return UserResponse(
        id=str(document["_id"]),
        name=document["name"],
        email=document["email"],
        role=document["role"],
    )


class AuthService:
    """Business logic for user registration and authentication."""

    def __init__(self, user_repository: UserRepository) -> None:
        """Initialize AuthService with a UserRepository."""
        self._user_repository = user_repository

    def register_user(self, payload: UserRegisterRequest) -> UserResponse:
        """Register a standard user account with an Argon2-hashed password."""
        password_hash = hash_password(payload.password)
        # Public registration always assigns standard 'user' role, never 'admin'.
        created = self._user_repository.create_user(
            name=payload.name,
            email=str(payload.email),
            password_hash=password_hash,
            role="user",
        )
        return _to_user_response(created)

    def authenticate_user(self, payload: UserLoginRequest) -> TokenResponse:
        """Verify credentials and issue a signed JWT access token."""
        user = self._user_repository.find_by_email(str(payload.email))
        if user is None or not verify_password(payload.password, user["password_hash"]):
            raise InvalidCredentialsError("Invalid email or password.")

        user_response = _to_user_response(user)
        access_token = create_access_token(
            subject=user_response.id,
            role=user_response.role,
        )
        return TokenResponse(access_token=access_token, user=user_response)
