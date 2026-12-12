from typing import Any

from pymongo.database import Database

from app.core.config import get_settings
from app.core.database import ensure_indexes, get_database
from app.core.security import hash_password
from app.repositories.user_repository import UserRepository


def seed_admin(db: Database | None = None) -> dict[str, Any]:
    """Create the initial admin account from .env settings if it does not exist."""
    settings = get_settings()
    target_db = db if db is not None else get_database()
    ensure_indexes(target_db)

    admin_email = settings.admin_email.strip().lower()
    repo = UserRepository(target_db)
    existing = repo.find_by_email(admin_email)
    if existing is not None:
        return existing

    return repo.create_user(
        name=settings.admin_name.strip(),
        email=admin_email,
        password_hash=hash_password(settings.admin_password),
        role="admin",
    )


if __name__ == "__main__":
    admin_doc = seed_admin()
    print(f"Admin ready: {admin_doc['email']} (role={admin_doc['role']})")
