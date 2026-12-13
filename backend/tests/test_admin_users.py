from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient


def _register_customer(client: TestClient, name: str, email: str) -> None:
    response = client.post(
        "/api/auth/register",
        json={
            "name": name,
            "email": email,
            "password": "StrongPassword123!",
        },
    )
    assert response.status_code == 201


def test_admin_can_view_all_customer_booking_details(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    """The admin report includes all customers and every booking without credentials."""
    endpoint = "/api/admin/users/bookings"
    assert client.get(endpoint).status_code == 401
    assert client.get(endpoint, headers=user_headers).status_code == 403

    _register_customer(client, "Kabir Mehta", "kabir@example.com")
    event_response = client.post(
        "/api/events",
        headers=admin_headers,
        json={
            "event_code": "MUM-ADMIN-01",
            "name": "Mumbai Jazz Evening",
            "venue": "Blue Hall, Mumbai",
            "category": "concert",
            "start_time": (
                datetime.now(timezone.utc) + timedelta(days=10)
            ).isoformat(),
            "ticket_price": 1200,
            "available_seats": 20,
        },
    )
    assert event_response.status_code == 201
    event_id = event_response.json()["id"]

    cancelled_booking = client.post(
        f"/api/events/{event_id}/book",
        headers=user_headers,
        json={
            "tickets": 2,
            "attendees": [{"name": "Priya Menon"}, {"name": "Asha Menon"}],
        },
    )
    assert cancelled_booking.status_code == 201
    cancelled_id = cancelled_booking.json()["id"]
    assert (
        client.post(
            f"/api/bookings/{cancelled_id}/cancel",
            headers=user_headers,
        ).status_code
        == 200
    )

    confirmed_booking = client.post(
        f"/api/events/{event_id}/book",
        headers=user_headers,
        json={"tickets": 1, "attendees": [{"name": "Priya Menon"}]},
    )
    assert confirmed_booking.status_code == 201

    response = client.get(endpoint, headers=admin_headers)
    assert response.status_code == 200
    customers = response.json()
    assert len(customers) == 2
    assert all(customer["role"] == "user" for customer in customers)
    assert all("password_hash" not in customer for customer in customers)

    priya = next(customer for customer in customers if customer["email"] == "priya@example.com")
    kabir = next(customer for customer in customers if customer["email"] == "kabir@example.com")
    assert priya["name"] == "Priya Menon"
    assert priya["created_at"]
    assert len(priya["bookings"]) == 2
    assert kabir["bookings"] == []

    cancelled = next(
        booking for booking in priya["bookings"] if booking["id"] == cancelled_id
    )
    assert cancelled["status"] == "cancelled"
    assert cancelled["cancelled_at"]
    assert cancelled["event_name"] == "Mumbai Jazz Evening"
    assert cancelled["event_code"] == "MUM-ADMIN-01"
    assert cancelled["venue"] == "Blue Hall, Mumbai"
    assert cancelled["tickets"] == 2
    assert cancelled["attendees"] == [
        {"name": "Priya Menon"},
        {"name": "Asha Menon"},
    ]
    assert cancelled["ticket_price"] == 1200
    assert cancelled["total_price"] == 2400
    assert cancelled["booked_at"]
    assert "password_hash" not in cancelled
