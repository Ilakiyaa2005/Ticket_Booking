from datetime import datetime, timedelta, timezone
from typing import Any

from pymongo.database import Database

from app.core.database import ensure_indexes, get_database


def _build_demo_events(now_utc: datetime) -> list[dict[str, Any]]:
    """Build realistic upcoming Indian events with INR pricing."""
    return [
        {
            "event_code": "MUM-NH7-26",
            "name": "NH7 Weekender: Mumbai Edition",
            "venue": "Jio World Garden, BKC, Mumbai",
            "category": "concert",
            "start_time": (now_utc + timedelta(days=5)).replace(
                hour=13, minute=0, second=0, microsecond=0
            ),
            "ticket_price": 2499.0,
            "available_seats": 180,
        },
        {
            "event_code": "BLR-SYMP-26",
            "name": "India Systems & Cloud Summit",
            "venue": "KTPO Convention Centre, Whitefield, Bengaluru",
            "category": "conference",
            "start_time": (now_utc + timedelta(days=9)).replace(
                hour=4, minute=0, second=0, microsecond=0
            ),
            "ticket_price": 3299.0,
            "available_seats": 120,
        },
        {
            "event_code": "CHE-ISL-26",
            "name": "Chennaiyin FC vs Bengaluru FC",
            "venue": "Jawaharlal Nehru Stadium, Chennai",
            "category": "sports",
            "start_time": (now_utc + timedelta(days=12)).replace(
                hour=14, minute=0, second=0, microsecond=0
            ),
            "ticket_price": 650.0,
            "available_seats": 340,
        },
        {
            "event_code": "DEL-PRIT-26",
            "name": "Dastangoi: Tales of Old Delhi",
            "venue": "Kamani Auditorium, Mandi House, New Delhi",
            "category": "theatre",
            "start_time": (now_utc + timedelta(days=15)).replace(
                hour=13, minute=30, second=0, microsecond=0
            ),
            "ticket_price": 850.0,
            "available_seats": 65,
        },
        {
            "event_code": "PUN-INDIE-26",
            "name": "When Chai Met Toast: Acoustic Night",
            "venue": "Mahalakshmi Lawns, Nagar Road, Pune",
            "category": "concert",
            "start_time": (now_utc + timedelta(days=19)).replace(
                hour=13, minute=30, second=0, microsecond=0
            ),
            "ticket_price": 1499.0,
            "available_seats": 0,
        },
        {
            "event_code": "HYD-DESIGN-26",
            "name": "Deccan Type & Craft Conference",
            "venue": "HICC Novotel, HITEC City, Hyderabad",
            "category": "conference",
            "start_time": (now_utc + timedelta(days=23)).replace(
                hour=4, minute=30, second=0, microsecond=0
            ),
            "ticket_price": 1999.0,
            "available_seats": 95,
        },
        {
            "event_code": "KOL-STAGE-26",
            "name": "Rabindra Sadan Contemporary Stage",
            "venue": "Rabindra Sadan, Nandan, Kolkata",
            "category": "theatre",
            "start_time": (now_utc + timedelta(days=27)).replace(
                hour=12, minute=30, second=0, microsecond=0
            ),
            "ticket_price": 500.0,
            "available_seats": 48,
        },
        {
            "event_code": "GOA-KABADDI-26",
            "name": "West Coast Pro Kabaddi Invitational",
            "venue": "Dr. Shyama Prasad Mukherjee Stadium, Goa",
            "category": "sports",
            "start_time": (now_utc + timedelta(days=32)).replace(
                hour=14, minute=30, second=0, microsecond=0
            ),
            "ticket_price": 799.0,
            "available_seats": 210,
        },
    ]


def seed_events(db: Database | None = None) -> tuple[int, int]:
    """Insert realistic Indian demo events idempotently by event_code."""
    target_db = db if db is not None else get_database()
    ensure_indexes(target_db)

    now_utc = datetime.now(timezone.utc)
    collection = target_db["events"]
    inserted = 0
    skipped = 0

    for event in _build_demo_events(now_utc):
        if collection.find_one({"event_code": event["event_code"]}) is not None:
            skipped += 1
            continue
        collection.insert_one({**event, "created_at": now_utc})
        inserted += 1

    return inserted, skipped


if __name__ == "__main__":
    created_count, existing_count = seed_events()
    print(f"Seeded events: {created_count} inserted, {existing_count} already existed.")
