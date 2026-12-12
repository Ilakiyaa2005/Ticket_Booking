from fastapi.testclient import TestClient


def test_health_check_returns_ok_and_database_status(client: TestClient) -> None:
    """GET /api/health should return 200 with app and database health status."""
    response = client.get("/api/health")

    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert payload["database"] == "connected"
