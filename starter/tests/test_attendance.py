from datetime import timedelta


def setup_member(client, activity, participant):
    member = client.post(f"/activities/{activity['id']}/join", headers=participant).json()
    return f"/activities/{activity['id']}/attendance/{member['user_id']}/confirm"


def test_confirmation_requires_activity_owner(client, activity, participant, other):
    url = setup_member(client, activity, participant)
    for headers in [participant, other]:
        response = client.post(url, headers=headers, json={"reason": "Forged confirmation"})
        assert response.status_code == 403


def test_confirmation_requires_join(client, activity, organizer, other):
    user_id = client.get("/me", headers=other).json()["id"]
    url = f"/activities/{activity['id']}/attendance/{user_id}/confirm"
    result = client.post(url, headers=organizer, json={"reason": "Arrived"})
    assert result.status_code == 409
    assert result.json()["detail"]["code"] == "not_joined"


def test_confirmation_requires_reason(client, activity, participant, organizer):
    url = setup_member(client, activity, participant)
    for payload in [{}, {"reason": "   "}, {"reason": "Okay", "checked_in_at": "forged"}]:
        assert client.post(url, headers=organizer, json=payload).status_code == 422


def test_check_in_closed_before_window(client, organizer, participant, payload, now):
    payload["check_in_opens_at"] = (now + timedelta(minutes=1)).isoformat()
    activity = client.post("/activities", headers=organizer, json=payload).json()
    url = setup_member(client, activity, participant)
    response = client.post(url, headers=organizer, json={"reason": "Early"})
    assert response.status_code == 409
    assert response.json()["detail"]["code"] == "check_in_closed"


def test_check_in_closes_at_event_end_without_scheduler(
    client,
    activity,
    organizer,
    participant,
    app,
    now,
):
    url = setup_member(client, activity, participant)
    app.state.clock = lambda: now + timedelta(hours=3)
    assert client.post(url, headers=organizer, json={"reason": "Late"}).status_code == 409
    detail = client.get(f"/activities/{activity['id']}", headers=participant).json()
    assert detail["status"] == "completed"
    assert detail["my_participation"]["checked_in_at"] is None
    assert detail["my_participation"]["membership"] == "joined"
    assert client.get("/activities", headers=participant).json() == []


def test_cancellation_rejects_confirmation(client, activity, organizer, participant):
    url = setup_member(client, activity, participant)
    client.post(f"/activities/{activity['id']}/cancel", headers=organizer)
    assert client.post(url, headers=organizer, json={"reason": "Arrived"}).status_code == 409


def test_attendance_is_optional(client, organizer, participant, payload):
    payload["attendance_mode"] = "none"
    payload.pop("check_in_opens_at")
    activity = client.post("/activities", headers=organizer, json=payload).json()
    url = setup_member(client, activity, participant)
    result = client.post(url, headers=organizer, json={"reason": "Arrived"})
    assert result.status_code == 409
    assert result.json()["detail"]["code"] == "attendance_disabled"
    assert client.get("/me/activities", headers=participant).json()[0]["id"] == activity["id"]


def test_one_organizer_cannot_confirm_another_organizers_event(
    client,
    activity,
    organizer,
    participant,
    other,
    payload,
):
    # Being an organizer of a different event confers no rights to this one.
    assert client.post("/activities", headers=other, json=payload).status_code == 201
    url = setup_member(client, activity, participant)
    assert client.post(url, headers=other, json={"reason": "Wrong organizer"}).status_code == 403
    assert (
        client.post(url, headers=organizer, json={"reason": "Correct organizer"}).status_code == 200
    )
