from datetime import datetime, timedelta, timezone

import pytest
from bson import ObjectId
from fastapi.testclient import TestClient
from pymongo.database import Database


def _create_upcoming_event(
    client: TestClient,
    admin_headers: dict[str, str],
    *,
    event_code: str = "MUM-LIVE-01",
    ticket_price: float = 1500.0,
    available_seats: int = 20,
    days_ahead: int = 10,
) -> dict:
    """Helper to create an upcoming event via the admin API."""
    res = client.post(
        "/api/events",
        json={
            "event_code": event_code,
            "name": "Prateek Kuhad Silhouettes Tour",
            "venue": "NSCI Dome, Mumbai",
            "category": "concert",
            "start_time": (datetime.now(timezone.utc) + timedelta(days=days_ahead)).isoformat(),
            "ticket_price": ticket_price,
            "available_seats": available_seats,
        },
        headers=admin_headers,
    )
    assert res.status_code == 201
    return res.json()


def _register_other_user_headers(client: TestClient) -> dict[str, str]:
    """Register and log in a second distinct standard user."""
    client.post(
        "/api/auth/register",
        json={
            "name": "Kabir Mehta",
            "email": "kabir@example.com",
            "password": "StrongPassword123!",
        },
    )
    login = client.post(
        "/api/auth/login",
        json={"email": "kabir@example.com", "password": "StrongPassword123!"},
    )
    return {"Authorization": f"Bearer {login.json()['access_token']}"}


def test_book_tickets_decrements_seats_and_snapshots_price(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
    test_db: Database,
) -> None:
    """Booking should decrement seats atomically and save price at booking time."""
    event = _create_upcoming_event(
        client,
        admin_headers,
        ticket_price=1250.0,
        available_seats=10,
    )
    event_id = event["id"]

    assert client.post(f"/api/events/{event_id}/book", json={"tickets": 2}).status_code == 401

    booking_res = client.post(
        f"/api/events/{event_id}/book",
        json={
            "tickets": 3,
            "attendees": [
                {"name": "Priya Mehta"},
                {"name": "Kabir Mehta"},
                {"name": "Asha Mehta"},
            ],
        },
        headers=user_headers,
    )
    assert booking_res.status_code == 201
    booking = booking_res.json()
    assert booking["event_id"] == event_id
    assert booking["tickets"] == 3
    assert booking["attendees"] == [
        {"name": "Priya Mehta"},
        {"name": "Kabir Mehta"},
        {"name": "Asha Mehta"},
    ]
    assert booking["ticket_price"] == 1250.0
    assert booking["total_price"] == 3750.0
    assert booking["status"] == "confirmed"
    booked_at = datetime.fromisoformat(booking["booked_at"].replace("Z", "+00:00"))
    assert booked_at.utcoffset() == timedelta(0)

    # Available seats decreased by 3
    event_after = client.get(f"/api/events/{event_id}", headers=user_headers).json()
    assert event_after["available_seats"] == 7
    upcoming = client.get("/api/events", headers=user_headers).json()
    listed_event = next(item for item in upcoming if item["id"] == event_id)
    assert listed_event["available_seats"] == 7

    # Admin updates price later; existing booking preserves price at booking time
    client.put(
        f"/api/events/{event_id}",
        json={"ticket_price": 2500.0},
        headers=admin_headers,
    )
    my_bookings = client.get("/api/bookings/me", headers=user_headers).json()
    assert len(my_bookings) == 1
    assert my_bookings[0]["attendees"] == booking["attendees"]
    assert my_bookings[0]["ticket_price"] == 1250.0
    assert my_bookings[0]["total_price"] == 3750.0


def test_book_tickets_validates_whole_numbers_and_available_seats(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    """Invalid ticket counts or oversell attempts must fail without changing seats."""
    event = _create_upcoming_event(client, admin_headers, available_seats=5)
    event_id = event["id"]

    for bad_tickets in (0, -2, 1.5, True):
        res = client.post(
            f"/api/events/{event_id}/book",
            json={"tickets": bad_tickets},
            headers=user_headers,
        )
        assert res.status_code == 422

    mismatched_attendees = client.post(
        f"/api/events/{event_id}/book",
        json={"tickets": 2, "attendees": [{"name": "Priya Mehta"}]},
        headers=user_headers,
    )
    assert mismatched_attendees.status_code == 422

    blank_attendee = client.post(
        f"/api/events/{event_id}/book",
        json={"tickets": 1, "attendees": [{"name": "  "}]},
        headers=user_headers,
    )
    assert blank_attendee.status_code == 422

    too_many = client.post(
        f"/api/events/{event_id}/book",
        json={"tickets": 6},
        headers=user_headers,
    )
    assert too_many.status_code == 409

    # Seats remain unchanged
    event_after = client.get(f"/api/events/{event_id}", headers=user_headers).json()
    assert event_after["available_seats"] == 5


def test_book_past_event_is_rejected(
    client: TestClient,
    user_headers: dict[str, str],
    test_db: Database,
) -> None:
    """Booking tickets for an event that already started/passed must be rejected."""
    inserted = test_db["events"].insert_one(
        {
            "event_code": "PAST-BOOK-01",
            "name": "Yesterday Jazz",
            "venue": "Blue Frog, Mumbai",
            "category": "concert",
            "start_time": datetime.now(timezone.utc) - timedelta(hours=2),
            "ticket_price": 900.0,
            "available_seats": 15,
        }
    )
    event_id = str(inserted.inserted_id)

    res = client.post(
        f"/api/events/{event_id}/book",
        json={"tickets": 2},
        headers=user_headers,
    )
    assert res.status_code == 400
    assert "started" in res.json()["detail"].lower() or "past" in res.json()["detail"].lower()

    stored = test_db["events"].find_one({"_id": inserted.inserted_id})
    assert stored is not None
    assert stored["available_seats"] == 15


def test_book_restores_seats_if_saving_booking_fails(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
    test_db: Database,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """If inserting the booking document fails after seat decrement, seats must be restored."""
    from app.repositories.booking_repository import BookingRepository

    event = _create_upcoming_event(client, admin_headers, available_seats=12)
    event_id = event["id"]

    def _boom(*args, **kwargs):
        raise RuntimeError("Simulated database write failure")

    monkeypatch.setattr(BookingRepository, "create_booking", _boom)

    with pytest.raises(RuntimeError, match="Simulated database write failure"):
        client.post(
            f"/api/events/{event_id}/book",
            json={"tickets": 4},
            headers=user_headers,
        )

    stored = test_db["events"].find_one({"_id": ObjectId(event_id)})
    assert stored is not None
    assert stored["available_seats"] == 12
    assert test_db["bookings"].count_documents({}) == 0


def test_add_seats_admin_only_and_whole_number_validation(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    """POST /api/events/:id/add-seats must enforce admin role and whole seats >= 1."""
    event = _create_upcoming_event(client, admin_headers, available_seats=10)
    event_id = event["id"]

    assert (
        client.post(
            f"/api/events/{event_id}/add-seats",
            json={"seats": 25},
            headers=user_headers,
        ).status_code
        == 403
    )

    for bad_seats in (0, -10, 4.5, False):
        assert (
            client.post(
                f"/api/events/{event_id}/add-seats",
                json={"seats": bad_seats},
                headers=admin_headers,
            ).status_code
            == 422
        )

    res = client.post(
        f"/api/events/{event_id}/add-seats",
        json={"seats": 50},
        headers=admin_headers,
    )
    assert res.status_code == 200
    assert res.json()["available_seats"] == 60


def test_my_bookings_returns_only_logged_in_users_bookings(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    """GET /api/bookings/me must require auth and isolate bookings per user."""
    assert client.get("/api/bookings/me").status_code == 401

    event = _create_upcoming_event(client, admin_headers, available_seats=30)
    other_headers = _register_other_user_headers(client)

    client.post(f"/api/events/{event['id']}/book", json={"tickets": 2}, headers=user_headers)
    client.post(f"/api/events/{event['id']}/book", json={"tickets": 4}, headers=other_headers)

    priya_bookings = client.get("/api/bookings/me", headers=user_headers).json()
    kabir_bookings = client.get("/api/bookings/me", headers=other_headers).json()

    assert len(priya_bookings) == 1
    assert priya_bookings[0]["tickets"] == 2
    assert priya_bookings[0]["attendees"] == []
    assert len(kabir_bookings) == 1
    assert kabir_bookings[0]["tickets"] == 4


def test_cancel_booking_owner_only_once_before_start_and_restores_seats(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
    test_db: Database,
) -> None:
    """Cancelling must work once for owner before event start, restoring seats."""
    event = _create_upcoming_event(client, admin_headers, available_seats=10)
    event_id = event["id"]
    other_headers = _register_other_user_headers(client)

    booking = client.post(
        f"/api/events/{event_id}/book",
        json={"tickets": 4},
        headers=user_headers,
    ).json()
    booking_id = booking["id"]

    # Non-owner cannot cancel
    forbidden = client.post(f"/api/bookings/{booking_id}/cancel", headers=other_headers)
    assert forbidden.status_code == 403

    # Owner cancels once -> succeeds and restores seats
    cancelled = client.post(f"/api/bookings/{booking_id}/cancel", headers=user_headers)
    assert cancelled.status_code == 200
    assert cancelled.json()["status"] == "cancelled"

    event_after = client.get(f"/api/events/{event_id}", headers=user_headers).json()
    assert event_after["available_seats"] == 10

    # Cannot cancel twice
    second_cancel = client.post(f"/api/bookings/{booking_id}/cancel", headers=user_headers)
    assert second_cancel.status_code == 409

    event_after_second = client.get(f"/api/events/{event_id}", headers=user_headers).json()
    assert event_after_second["available_seats"] == 10

    # Cannot cancel after event has started
    booking2 = client.post(
        f"/api/events/{event_id}/book",
        json={"tickets": 2},
        headers=user_headers,
    ).json()
    test_db["events"].update_one(
        {"_id": ObjectId(event_id)},
        {"$set": {"start_time": datetime.now(timezone.utc) - timedelta(minutes=5)}},
    )
    late_cancel = client.post(
        f"/api/bookings/{booking2['id']}/cancel",
        headers=user_headers,
    )
    assert late_cancel.status_code == 400
    stored_event = test_db["events"].find_one({"_id": ObjectId(event_id)})
    assert stored_event is not None
    assert stored_event["available_seats"] == 8
