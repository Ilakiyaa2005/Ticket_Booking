from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient
from pymongo.database import Database


def _future_iso(days: int = 10) -> str:
    """Return an ISO-8601 UTC timestamp in the future."""
    return (datetime.now(timezone.utc) + timedelta(days=days)).isoformat()


def _event_payload(**overrides: object) -> dict[str, object]:
    """Build a valid event creation payload with optional overrides."""
    base: dict[str, object] = {
        "event_code": "IND-ROCK-01",
        "name": "NH7 Weekender Pune",
        "venue": "Mahalakshmi Lawns, Pune",
        "category": "concert",
        "start_time": _future_iso(14),
        "ticket_price": 2499.0,
        "available_seats": 150,
    }
    base.update(overrides)
    return base


def test_create_event_requires_admin_and_persists_utc(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
    test_db: Database,
) -> None:
    """POST /api/events should require admin role, enforce UTC storage, and return 201."""
    payload = _event_payload(
        event_code="  ind-rock-01 ",
        start_time=(
            datetime.now(timezone(timedelta(hours=5, minutes=30))) + timedelta(days=7)
        ).isoformat(),
    )

    assert client.post("/api/events", json=payload).status_code == 401
    assert (
        client.post("/api/events", json=payload, headers=user_headers).status_code == 403
    )

    response = client.post("/api/events", json=payload, headers=admin_headers)

    assert response.status_code == 201
    data = response.json()
    assert isinstance(data["id"], str) and data["id"]
    assert data["event_code"] == "IND-ROCK-01"
    assert data["name"] == "NH7 Weekender Pune"
    assert data["venue"] == "Mahalakshmi Lawns, Pune"
    assert data["category"] == "concert"
    assert data["ticket_price"] == 2499.0
    assert data["available_seats"] == 150
    parsed_time = datetime.fromisoformat(data["start_time"].replace("Z", "+00:00"))
    assert parsed_time.utcoffset() == timedelta(0)

    stored = test_db["events"].find_one({"event_code": "IND-ROCK-01"})
    assert stored is not None


def test_create_event_rejects_duplicate_event_code(
    client: TestClient,
    admin_headers: dict[str, str],
) -> None:
    """POST /api/events must reject duplicate event codes with 409 Conflict."""
    first = client.post(
        "/api/events",
        json=_event_payload(event_code="BLR-CONF-01"),
        headers=admin_headers,
    )
    assert first.status_code == 201

    duplicate = client.post(
        "/api/events",
        json=_event_payload(event_code="blr-conf-01", name="Different Event"),
        headers=admin_headers,
    )

    assert duplicate.status_code == 409
    assert "already exists" in duplicate.json()["detail"].lower()


def test_create_event_validates_seats_and_price(
    client: TestClient,
    admin_headers: dict[str, str],
) -> None:
    """POST /api/events must require whole-number seats >= 1 and non-negative price."""
    for invalid_seats in (0, -5, 12.5, True):
        res = client.post(
            "/api/events",
            json=_event_payload(available_seats=invalid_seats),
            headers=admin_headers,
        )
        assert res.status_code == 422

    negative_price = client.post(
        "/api/events",
        json=_event_payload(ticket_price=-100),
        headers=admin_headers,
    )
    assert negative_price.status_code == 422


def test_list_upcoming_events_requires_auth_and_excludes_past_events(
    client: TestClient,
    user_headers: dict[str, str],
    test_db: Database,
) -> None:
    """GET /api/events should require JWT and return only future events sorted by start_time."""
    assert client.get("/api/events").status_code == 401

    now = datetime.now(timezone.utc)
    test_db["events"].insert_many(
        [
            {
                "event_code": "PAST-01",
                "name": "Past Classical Night",
                "venue": "NCPA, Mumbai",
                "category": "concert",
                "start_time": now - timedelta(days=2),
                "ticket_price": 999.0,
                "available_seats": 40,
            },
            {
                "event_code": "UP-02",
                "name": "Bengaluru Tech Summit",
                "venue": "Bangalore Palace",
                "category": "conference",
                "start_time": now + timedelta(days=20),
                "ticket_price": 1999.0,
                "available_seats": 200,
            },
            {
                "event_code": "UP-01",
                "name": "Mumbai Indie Fest",
                "venue": "Jio World Garden, Mumbai",
                "category": "concert",
                "start_time": now + timedelta(days=5),
                "ticket_price": 1499.0,
                "available_seats": 80,
            },
        ]
    )

    response = client.get("/api/events", headers=user_headers)

    assert response.status_code == 200
    events = response.json()
    assert [item["event_code"] for item in events] == ["UP-01", "UP-02"]


def test_get_event_by_id_requires_auth_and_handles_missing(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    """GET /api/events/:id should return event details for authenticated users or 404."""
    created = client.post(
        "/api/events",
        json=_event_payload(event_code="DEL-THEATRE-01"),
        headers=admin_headers,
    ).json()
    event_id = created["id"]

    assert client.get(f"/api/events/{event_id}").status_code == 401

    res = client.get(f"/api/events/{event_id}", headers=user_headers)
    assert res.status_code == 200
    assert res.json()["event_code"] == "DEL-THEATRE-01"

    missing = client.get(
        "/api/events/000000000000000000000000",
        headers=user_headers,
    )
    assert missing.status_code == 404


def test_update_event_admin_only_and_rejects_duplicate_event_code(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    """PUT /api/events/:id must enforce admin role and reject colliding event_code."""
    first = client.post(
        "/api/events",
        json=_event_payload(event_code="EVT-101"),
        headers=admin_headers,
    ).json()
    second = client.post(
        "/api/events",
        json=_event_payload(event_code="EVT-102", name="Chennai Comedy Night"),
        headers=admin_headers,
    ).json()

    assert (
        client.put(
            f"/api/events/{second['id']}",
            json={"name": "Hack Attempt"},
            headers=user_headers,
        ).status_code
        == 403
    )

    # Updating own details while keeping own event_code succeeds
    self_update = client.put(
        f"/api/events/{second['id']}",
        json={
            "event_code": "EVT-102",
            "name": "Chennai Standup Special",
            "ticket_price": 799.0,
        },
        headers=admin_headers,
    )
    assert self_update.status_code == 200
    assert self_update.json()["name"] == "Chennai Standup Special"
    assert self_update.json()["ticket_price"] == 799.0

    # Updating event_code to another event's code fails with 409
    conflict = client.put(
        f"/api/events/{second['id']}",
        json={"event_code": "evt-101"},
        headers=admin_headers,
    )
    assert conflict.status_code == 409
    assert "already exists" in conflict.json()["detail"].lower()

    # Nonexistent event returns 404
    missing = client.put(
        "/api/events/000000000000000000000000",
        json={"name": "Ghost"},
        headers=admin_headers,
    )
    assert missing.status_code == 404


def test_delete_event_admin_only(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    """DELETE /api/events/:id must enforce admin role and remove the event."""
    created = client.post(
        "/api/events",
        json=_event_payload(event_code="HYD-SPORT-01"),
        headers=admin_headers,
    ).json()
    event_id = created["id"]

    assert (
        client.delete(f"/api/events/{event_id}", headers=user_headers).status_code
        == 403
    )

    deleted = client.delete(f"/api/events/{event_id}", headers=admin_headers)
    assert deleted.status_code == 200

    assert client.get(f"/api/events/{event_id}", headers=user_headers).status_code == 404
    assert (
        client.delete(f"/api/events/{event_id}", headers=admin_headers).status_code
        == 404
    )
