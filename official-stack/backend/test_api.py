"""Prototype contract smoke tests. Execute after installing requirements.

These checks do not replace Supabase integration and RLS tests.
"""
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)
SAMPLE_ACTIVITY = "00000000-0000-0000-0000-000000000001"


def test_health_contract():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_join_requires_auth():
    response = client.post(f"/api/v1/activities/{SAMPLE_ACTIVITY}/join")
    assert response.status_code == 401


def test_chat_requires_auth():
    response = client.get(f"/api/v1/activities/{SAMPLE_ACTIVITY}/chat-access")
    assert response.status_code == 401


def test_leave_requires_auth():
    response = client.delete(f"/api/v1/activities/{SAMPLE_ACTIVITY}/join")
    assert response.status_code == 401



def test_hardware_check_in_requires_device_key():
    response = client.post(
        "/api/v1/hardware/check-in",
        json={
            "activity_id": SAMPLE_ACTIVITY,
            "credential_value": "DEMO-TAG-001",
            "method": "NFC",
        },
    )
    assert response.status_code == 401
