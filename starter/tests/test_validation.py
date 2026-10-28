from datetime import timedelta

import pytest


@pytest.mark.parametrize(
    "change",
    [
        {"title": "   "},
        {"capacity": 0},
        {"capacity": 1.5},
        {"capacity": True},
        {"latitude": 91},
        {"longitude": -181},
        {"category": ""},
        {"organizer_id": "forged-organizer"},
        {"attendance_mode": "rfid"},
        {"starts_at": "2030-05-10T10:00:00"},
    ],
)
def test_reject_invalid_fields(client, organizer, payload, change):
    payload.update(change)
    assert client.post("/activities", headers=organizer, json=payload).status_code == 422


@pytest.mark.parametrize("days", [-1, 0, 15])
def test_publication_window(client, organizer, payload, now, days):
    payload["starts_at"] = (now + timedelta(days=days)).isoformat()
    payload["ends_at"] = (now + timedelta(days=days, hours=1)).isoformat()
    payload.pop("check_in_opens_at")
    result = client.post("/activities", headers=organizer, json=payload)
    assert result.status_code == 422


def test_fourteen_day_boundary_is_inclusive(client, organizer, payload, now):
    payload["starts_at"] = (now + timedelta(days=14)).isoformat()
    payload["ends_at"] = (now + timedelta(days=14, hours=1)).isoformat()
    payload.pop("check_in_opens_at")
    assert client.post("/activities", headers=organizer, json=payload).status_code == 201


def test_end_must_follow_start(client, organizer, payload):
    payload["ends_at"] = payload["starts_at"]
    assert client.post("/activities", headers=organizer, json=payload).status_code == 422


def test_check_in_window_cannot_extend_past_event(client, organizer, payload, now):
    payload["check_in_closes_at"] = (now + timedelta(hours=4)).isoformat()
    assert client.post("/activities", headers=organizer, json=payload).status_code == 422


def test_disabled_attendance_rejects_window(client, organizer, payload):
    payload["attendance_mode"] = "none"
    assert client.post("/activities", headers=organizer, json=payload).status_code == 422
