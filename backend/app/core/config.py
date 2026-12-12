from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables and .env."""

    mongo_uri: str = "mongodb://localhost:27017"
    mongo_db_name: str = "event_booking"
    mongo_test_db_name: str = "event_booking_test"

    jwt_secret_key: str = "change-this-to-a-long-random-secret-key"
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 60

    admin_name: str = "Site Admin"
    admin_email: str = "admin@example.com"
    admin_password: str = "ChangeMeStrongPassword123!"

    cors_origins: str = "http://localhost:5173"

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings."""
    return Settings()
