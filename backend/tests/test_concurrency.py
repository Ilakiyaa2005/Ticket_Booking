from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone

from bson import ObjectId
from fastapi.testclient import TestClient
from pymongo.database import Database


def test_concurrent_bookings_never_oversell(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
    test_db: Database,
) -> None:
    """Concurrent booking requests for remaining seats must never oversell."""
    event = client.post(
        "/api/events",
        json={
            "event_code": "CONC-01",
            "name": "Limited Vinyl Listening Session",
            "venue": "The Revolver Club, Mumbai",
            "category": "concert",
            "start_time": (datetime.now(timezone.utc) + timedelta(days=5)).isoformat(),
            "ticket_price": 800.0,
            "available_seats": 5,
        },
        headers=admin_headers,
    ).json()
    event_id = event["id"]

    def attempt_book(_: int) -> int:
        res = client.post(
            f"/api/events/{event_id}/book",
            json={"tickets": 2},
            headers=user_headers,
        )
        return res.status_code

    with ThreadPoolExecutor(max_workers=10) as pool:
        statuses = list(pool.map(attempt_book, range(10)))

    assert statuses.count(201) == 2
    assert statuses.count(409) == 8

    stored_event = test_db["events"].find_one({"_id": ObjectId(event_id)})
    assert stored_event is not None
    assert stored_event["available_seats"] == 1
    assert test_db["bookings"].count_documents({"event_id": event_id, "status": "confirmed"}) == 2


def test_concurrent_cancellations_restore_seats_only_once(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
    test_db: Database,
) -> None:
    """Simultaneous cancel calls on the same booking must restore seats at most once."""
    event = client.post(
        "/api/events",
        json={
            "event_code": "CONC-CANCEL-01",
            "name": "Delhi Indie Showcase",
            "venue": "Siri Fort, New Delhi",
            "category": "concert",
            "start_time": (datetime.now(timezone.utc) + timedelta(days=6)).isoformat(),
            "ticket_price": 1000.0,
            "available_seats": 10,
        },
        headers=admin_headers,
    ).json()
    event_id = event["id"]

    booking = client.post(
        f"/api/events/{event_id}/book",
        json={"tickets": 4},
        headers=user_headers,
    ).json()
    booking_id = booking["id"]

    def attempt_cancel(_: int) -> int:
        res = client.post(
            f"/api/bookings/{booking_id}/cancel",
            headers=user_headers,
        )
        return res.status_code

    with ThreadPoolExecutor(max_workers=6) as pool:
        statuses = list(pool.map(attempt_cancel, range(6)))

    assert statuses.count(200) == 1
    assert statuses.count(409) == 5

    stored_event = test_db["events"].find_one({"_id": ObjectId(event_id)})
    assert stored_event is not None
    assert stored_event["available_seats"] == 10
