from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from threading import Barrier

import pytest


def join(client, activity, headers):
    return client.post(f"/activities/{activity['id']}/join", headers=headers)


def test_full_journey_and_private_attendance(
    client,
    activity,
    organizer,
    participant,
    other,
):
    joined = join(client, activity, participant)
    assert joined.status_code == 200
    member = joined.json()
    assert member["membership"] == "joined"
    assert member["checked_in_at"] is None
    mine = client.get("/me/activities", headers=participant).json()
    assert [item["id"] for item in mine] == [activity["id"]]
    confirm = f"/activities/{activity['id']}/attendance/{member['user_id']}/confirm"
    accepted = client.post(confirm, headers=organizer, json={"reason": "Seen at venue"})
    assert accepted.status_code == 200
    assert accepted.json()["already_confirmed"] is False
    assert accepted.json()["participation"]["check_in_method"] == "manual"
    timestamp = accepted.json()["participation"]["checked_in_at"]
    repeated = client.post(confirm, headers=organizer, json={"reason": "Retry"})
    assert repeated.status_code == 200
    assert repeated.json()["already_confirmed"] is True
    assert repeated.json()["participation"]["checked_in_at"] == timestamp
    detail = client.get(f"/activities/{activity['id']}", headers=participant).json()
    assert detail["joined_count"] == detail["checked_in_count"] == 1
    outsider = client.get(f"/activities/{activity['id']}", headers=other).json()
    assert outsider["my_participation"] is None
    assert "participants" not in outsider
    for suffix in ["participants", "attendance-audit"]:
        url = f"/activities/{activity['id']}/{suffix}"
        assert client.get(url, headers=other).status_code == 403
        assert client.get(url, headers=participant).status_code == 403
        assert len(client.get(url, headers=organizer).json()) == 1


def test_duplicate_join_and_capacity(client, organizer, participant, other, payload):
    payload["capacity"] = 1
    activity = client.post("/activities", headers=organizer, json=payload).json()
    assert join(client, activity, participant).status_code == 200
    duplicate = join(client, activity, participant)
    assert duplicate.status_code == 409
    assert duplicate.json()["detail"]["code"] == "already_joined"
    full = join(client, activity, other)
    assert full.status_code == 409
    assert full.json()["detail"]["code"] == "activity_full"


def test_last_seat_is_not_oversubscribed(client, organizer, participant, other, payload):
    # Warm up both users so this checks concurrent seat allocation, not profile creation.
    client.get("/me", headers=participant)
    client.get("/me", headers=other)
    payload["capacity"] = 1
    activity = client.post("/activities", headers=organizer, json=payload).json()
    barrier = Barrier(2)

    def simultaneous_join(headers):
        barrier.wait(timeout=5)
        return join(client, activity, headers)

    with ThreadPoolExecutor(max_workers=2) as pool:
        futures = [pool.submit(simultaneous_join, header) for header in [participant, other]]
        results = [future.result() for future in futures]
    assert sorted(response.status_code for response in results) == [200, 409]
    detail = client.get(f"/activities/{activity['id']}", headers=organizer).json()
    assert detail["joined_count"] == 1


def test_leave_rejoin_resets_attendance_and_preserves_audit(
    client,
    activity,
    participant,
    organizer,
):
    member = join(client, activity, participant).json()
    confirm = f"/activities/{activity['id']}/attendance/{member['user_id']}/confirm"
    client.post(confirm, headers=organizer, json={"reason": "Arrived"})
    left = client.post(f"/activities/{activity['id']}/leave", headers=participant)
    assert left.status_code == 200
    assert left.json()["membership"] == "left"
    assert left.json()["checked_in_at"] is None
    assert client.get("/me/activities", headers=participant).json() == []
    rejoined = join(client, activity, participant).json()
    assert rejoined["id"] == member["id"]
    assert rejoined["checked_in_at"] is None
    audit = client.get(f"/activities/{activity['id']}/attendance-audit", headers=organizer).json()
    assert {entry["action"] for entry in audit} == {"manual_confirm", "leave_reset"}
    reset = next(entry for entry in audit if entry["action"] == "leave_reset")
    assert reset["previous_checked_in_at"] is not None


def test_leave_frees_capacity(client, payload, organizer, participant, other):
    payload["capacity"] = 1
    activity = client.post("/activities", headers=organizer, json=payload).json()
    join(client, activity, participant)
    assert (
        client.post(f"/activities/{activity['id']}/leave", headers=participant).status_code == 200
    )
    assert join(client, activity, other).status_code == 200


def test_join_and_leave_close_at_start(client, activity, participant, other, app, now):
    join(client, activity, participant)
    app.state.clock = lambda: now + timedelta(hours=1)
    assert join(client, activity, other).status_code == 409
    assert (
        client.post(f"/activities/{activity['id']}/leave", headers=participant).status_code == 409
    )


def test_join_rechecks_time_after_acquiring_event_lock(client, activity, participant, app, now):
    times = iter([now, now + timedelta(hours=1)])
    app.state.clock = lambda: next(times)
    result = join(client, activity, participant)
    assert result.status_code == 409
    assert result.json()["detail"]["code"] == "activity_started"


def test_cancel_is_owner_only_and_closes_join(client, activity, organizer, participant):
    url = f"/activities/{activity['id']}/cancel"
    assert client.post(url, headers=participant).status_code == 403
    assert client.post(url, headers=organizer).status_code == 200
    assert client.post(url, headers=organizer).status_code == 200
    assert join(client, activity, participant).json()["detail"]["code"] == "activity_cancelled"
    assert client.get("/activities", headers=participant).json() == []


def test_discovery_filters_and_my_organizer_events(client, activity, organizer, participant):
    assert (
        client.get("/activities?category=study", headers=participant).json()[0]["id"]
        == activity["id"]
    )
    assert client.get("/activities?category=running", headers=participant).json() == []
    assert client.get("/me/activities", headers=organizer).json()[0]["id"] == activity["id"]
    assert client.get("/activities?limit=101", headers=participant).status_code == 422
    assert client.get("/activities?offset=-1", headers=participant).status_code == 422


@pytest.mark.parametrize(
    "path",
    [
        "/activities/not-a-uuid",
        "/activities/00000000-0000-4000-8000-000000000099",
    ],
)
def test_invalid_and_missing_activity(client, participant, path):
    assert client.get(path, headers=participant).status_code in {404, 422}
