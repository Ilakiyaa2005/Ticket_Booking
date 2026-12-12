from datetime import datetime, timezone
from typing import Any


def strip_non_empty(value: str, field_name: str) -> str:
    """Trim whitespace and reject blank strings."""
    cleaned = value.strip()
    if not cleaned:
        raise ValueError(f"{field_name} must not be blank.")
    return cleaned


def normalize_utc(value: datetime) -> datetime:
    """Convert any datetime to timezone-aware UTC."""
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


def ensure_whole_int(value: Any) -> int:
    """Ensure value is strictly a whole integer (rejecting booleans and floats)."""
    if isinstance(value, bool) or not isinstance(value, int):
        raise ValueError("Value must be a whole number.")
    return value
