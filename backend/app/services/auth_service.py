from app.core.security import hash_password
from app.models.user import UserRegisterRequest, UserResponse
from app.repositories.user_repository import UserRepository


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
        return UserResponse(
            id=str(created["_id"]),
            name=created["name"],
            email=created["email"],
            role=created["role"],
        )
