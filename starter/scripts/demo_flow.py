"""Run against the local API. No Supabase credentials or hardware needed."""

import os
from datetime import UTC, datetime, timedelta

import httpx

base_url = os.getenv("API_URL", "http://127.0.0.1:8000")
organizer = {"Authorization": "Bearer demo-organizer"}
participant = {"Authorization": "Bearer demo-participant"}


def checked(response):
    response.raise_for_status()
    return response.json()


def main():
    now = datetime.now(UTC)
    with httpx.Client(base_url=base_url, timeout=10, trust_env=False) as api:
        me = checked(api.get("/me", headers=participant))
        activity = checked(
            api.post(
                "/activities",
                headers=organizer,
                json={
                    "title": "ActivityMap first demo",
                    "description": "Create, join and confirm an arrival",
                    "category": "study",
                    "location_name": "Sejong campus",
                    "latitude": 37.5509,
                    "longitude": 127.0743,
                    "starts_at": (now + timedelta(hours=1)).isoformat(),
                    "ends_at": (now + timedelta(hours=2)).isoformat(),
                    "capacity": 3,
                    "attendance_mode": "manual",
                    "check_in_opens_at": (now - timedelta(minutes=1)).isoformat(),
                },
            )
        )
        print(f"1. Created event: {activity['id']}")
        url = f"/activities/{activity['id']}"
        member = checked(api.post(f"{url}/join", headers=participant))
        assert member["membership"] == "joined" and member["checked_in_at"] is None
        print("2. Participant joined; arrival is still unconfirmed")
        my_activities = checked(api.get("/me/activities", headers=participant))
        assert any(item["id"] == activity["id"] for item in my_activities)
        confirm_url = f"{url}/attendance/{me['id']}/confirm"
        first = checked(api.post(confirm_url, headers=organizer, json={"reason": "Seen at venue"}))
        assert first["already_confirmed"] is False
        second = checked(api.post(confirm_url, headers=organizer, json={"reason": "Network retry"}))
        assert second["already_confirmed"] is True
        assert second["participation"]["checked_in_at"] == first["participation"]["checked_in_at"]
        result = checked(api.get(url, headers=participant))
        assert result["joined_count"] == result["checked_in_count"] == 1
        print("3. Organizer confirmed arrival; retry preserved the original timestamp")
        print("4. Verified: 1 joined, 1 checked in, no duplicate attendee")
        print("PASS: the first ActivityMap scenario works through HTTP")


if __name__ == "__main__":
    main()
