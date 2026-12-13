from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient
from pymongo.database import Database


def _seed_sample_events(test_db: Database) -> datetime:
    """Insert a diverse set of past and upcoming Indian events into test_db."""
    now = datetime.now(timezone.utc)
    test_db["events"].insert_many(
        [
            {
                "event_code": "PAST-CON-01",
                "name": "Past Indie Showcase",
                "venue": "AntiSocial, Mumbai",
                "category": "concert",
                "start_time": now - timedelta(days=3),
                "ticket_price": 1200.0,
                "available_seats": 50,
            },
            {
                "event_code": "MUM-CON-01",
                "name": "Mumbai Indie Fest",
                "venue": "Jio World Garden, Mumbai",
                "category": "concert",
                "start_time": now + timedelta(days=5),
                "ticket_price": 1499.0,
                "available_seats": 100,
            },
            {
                "event_code": "PUN-CON-02",
                "name": "Rock + Roll (Live) Pune",
                "venue": "Mahalakshmi Lawns, Pune",
                "category": "concert",
                "start_time": now + timedelta(days=12),
                "ticket_price": 2499.0,
                "available_seats": 120,
            },
            {
                "event_code": "BLR-TECH-01",
                "name": "Bengaluru Systems Conf",
                "venue": "Bangalore Palace, Bengaluru",
                "category": "conference",
                "start_time": now + timedelta(days=20),
                "ticket_price": 3500.0,
                "available_seats": 200,
            },
            {
                "event_code": "MUM-TH-01",
                "name": "Prithvi Theatre Evening",
                "venue": "Prithvi Theatre, Mumbai",
                "category": "theatre",
                "start_time": now + timedelta(days=8),
                "ticket_price": 750.0,
                "available_seats": 60,
            },
        ]
    )
    return now


def test_search_requires_authentication(client: TestClient) -> None:
    """GET /api/events/search must reject unauthenticated requests with 401."""
    assert client.get("/api/events/search").status_code == 401


def test_search_by_name_and_venue_case_insensitive_partial(
    client: TestClient,
    user_headers: dict[str, str],
    test_db: Database,
) -> None:
    """Search should match event names, codes, and venues case-insensitively."""
    _seed_sample_events(test_db)

    by_name = client.get(
        "/api/events/search",
        params={"name": "indie"},
        headers=user_headers,
    )
    assert by_name.status_code == 200
    assert [e["event_code"] for e in by_name.json()] == ["MUM-CON-01"]

    special_chars = client.get(
        "/api/events/search",
        params={"name": "Rock + Roll (Live)"},
        headers=user_headers,
    )
    assert special_chars.status_code == 200
    assert [e["event_code"] for e in special_chars.json()] == ["PUN-CON-02"]

    by_code = client.get(
        "/api/events/search",
        params={"name": "PUN-CON-02"},
        headers=user_headers,
    )
    assert by_code.status_code == 200
    assert [e["event_code"] for e in by_code.json()] == ["PUN-CON-02"]

    by_category_keyword = client.get(
        "/api/events/search",
        params={"name": "concerts"},
        headers=user_headers,
    )
    assert by_category_keyword.status_code == 200
    assert [e["event_code"] for e in by_category_keyword.json()] == [
        "MUM-CON-01",
        "PUN-CON-02",
    ]

    by_theatre_spelling = client.get(
        "/api/events/search",
        params={"name": "theater"},
        headers=user_headers,
    )
    assert by_theatre_spelling.status_code == 200
    assert [e["event_code"] for e in by_theatre_spelling.json()] == ["MUM-TH-01"]

    by_venue = client.get(
        "/api/events/search",
        params={"venue": "mumbai"},
        headers=user_headers,
    )
    assert by_venue.status_code == 200
    assert [e["event_code"] for e in by_venue.json()] == ["MUM-CON-01", "MUM-TH-01"]


def test_search_by_category(
    client: TestClient,
    user_headers: dict[str, str],
    test_db: Database,
) -> None:
    """Search should filter upcoming events by category case-insensitively."""
    _seed_sample_events(test_db)

    res = client.get(
        "/api/events/search",
        params={"category": "CONCERT"},
        headers=user_headers,
    )
    assert res.status_code == 200
    assert [e["event_code"] for e in res.json()] == ["MUM-CON-01", "PUN-CON-02"]


def test_search_by_date_range_utc(
    client: TestClient,
    user_headers: dict[str, str],
    test_db: Database,
) -> None:
    """Search should filter upcoming events within UTC start_date and end_date."""
    now = _seed_sample_events(test_db)
    start_dt = (now + timedelta(days=7)).isoformat()
    end_dt = (now + timedelta(days=15)).isoformat()

    res = client.get(
        "/api/events/search",
        params={"start_date": start_dt, "end_date": end_dt},
        headers=user_headers,
    )
    assert res.status_code == 200
    assert [e["event_code"] for e in res.json()] == ["MUM-TH-01", "PUN-CON-02"]

    # Date-only string for end_date should include events on that UTC day
    target_day = (now + timedelta(days=5)).date().isoformat()
    day_res = client.get(
        "/api/events/search",
        params={"start_date": target_day, "end_date": target_day},
        headers=user_headers,
    )
    assert day_res.status_code == 200
    assert [e["event_code"] for e in day_res.json()] == ["MUM-CON-01"]


def test_search_by_price_range(
    client: TestClient,
    user_headers: dict[str, str],
    test_db: Database,
) -> None:
    """Search should filter upcoming events within min_price and max_price."""
    _seed_sample_events(test_db)

    res = client.get(
        "/api/events/search",
        params={"min_price": 750, "max_price": 2000},
        headers=user_headers,
    )
    assert res.status_code == 200
    assert [e["event_code"] for e in res.json()] == ["MUM-CON-01", "MUM-TH-01"]


def test_search_combines_filters_and_rejects_invalid_ranges(
    client: TestClient,
    user_headers: dict[str, str],
    test_db: Database,
) -> None:
    """Search should combine multiple filters and reject inverted min/max ranges."""
    now = _seed_sample_events(test_db)

    combined = client.get(
        "/api/events/search",
        params={
            "category": "concert",
            "venue": "Mumbai",
            "min_price": 1000,
            "max_price": 2000,
            "start_date": (now + timedelta(days=1)).isoformat(),
            "end_date": (now + timedelta(days=10)).isoformat(),
        },
        headers=user_headers,
    )
    assert combined.status_code == 200
    assert [e["event_code"] for e in combined.json()] == ["MUM-CON-01"]

    bad_price = client.get(
        "/api/events/search",
        params={"min_price": 2000, "max_price": 500},
        headers=user_headers,
    )
    assert bad_price.status_code == 400

    bad_dates = client.get(
        "/api/events/search",
        params={
            "start_date": (now + timedelta(days=10)).isoformat(),
            "end_date": (now + timedelta(days=2)).isoformat(),
        },
        headers=user_headers,
    )
    assert bad_dates.status_code == 400
