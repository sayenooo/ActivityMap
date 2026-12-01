#!/usr/bin/env python3
"""Preview or publish ten clearly labeled activities to an isolated test project."""
import argparse
import json
import os
from datetime import datetime, timedelta, timezone
from smoke_staging import request, require, require_isolated_target, validated_base_url

EXAMPLES = (
    ("Sports", "Badminton practice", "Sports area", 37.5503, 127.0731),
    ("Study", "Study together", "Study area", 37.5507, 127.0734),
    ("Social", "International student meetup", "Gathering area", 37.5499, 127.0735),
    ("Arts", "Sketch and draw", "Creative space", 37.5505, 127.0727),
    ("Outdoors", "Afternoon walk", "Walking area", 37.5510, 127.0730),
    ("Food & Drinks", "Coffee and conversation", "Cafe area", 37.5500, 127.0726),
    ("Music", "Acoustic music session", "Music space", 37.5508, 127.0738),
    ("Gaming", "Board game evening", "Common area", 37.5498, 127.0740),
    ("Technology", "Python coding meetup", "Computer lab area", 37.5504, 127.0743),
    ("Volunteering", "Campus clean-up", "Meeting point", 37.5511, 127.0725),
)

def make_drafts(now):
    if now.tzinfo is None:
        raise ValueError("Timezone required")
    drafts = []
    for i, (category, title, location, lat, lon) in enumerate(EXAMPLES):
        start = now + timedelta(hours=2 + i * 3)
        drafts.append({
            "title": "[DEMO] " + title,
            "description": "Synthetic activity for an isolated ActivityMap demonstration only.",
            "category": category, "location_name": "Demo: " + location,
            "latitude": lat, "longitude": lon,
            "start_at": start.isoformat(),
            "end_at": (start + timedelta(minutes=90)).isoformat(),
            "capacity": 8, "registration_open": True, "attendance_enabled": False,
        })
    return drafts

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apply", action="store_true", help="Publish to an isolated test project")
    args = parser.parse_args()
    drafts = make_drafts(datetime.now(timezone.utc))
    if not args.apply:
        print(json.dumps(drafts, indent=2))
        return
    if os.getenv("ACTIVITYMAP_TEST_ONLY") != "YES":
        raise RuntimeError("Refusing writes: ACTIVITYMAP_TEST_ONLY=YES required")
    base = validated_base_url(require("ACTIVITYMAP_API_BASE_URL"))
    require_isolated_target(base, isolated=os.getenv("ACTIVITYMAP_ISOLATED_TEST_PROJECT", ""),
                            allowed_origin=os.getenv("ACTIVITYMAP_TEST_ALLOWED_ORIGIN", ""))
    session = request(base, "POST", "/auth/login", data={
        "email": require("ACTIVITYMAP_ORGANIZER_EMAIL"),
        "password": require("ACTIVITYMAP_ORGANIZER_PASSWORD"),
    })
    token = session["access_token"]
    # Serial repeats skip existing discoverable titles; no edits or deletes.
    existing = {row["title"] for row in request(base, "GET", "/activities")}
    for draft in drafts:
        title = draft["title"]
        if title in existing:
            print("SKIP:", title)
            continue
        request(base, "POST", "/activities", token=token, data=draft)
        print("CREATED:", title)
    actual = {row["title"] for row in request(base, "GET", "/activities")}
    if {draft["title"] for draft in drafts} - actual:
        raise RuntimeError("Demo verification failed: some activities are not discoverable")
    print("PASS: all ten demo activity titles are discoverable")

if __name__ == "__main__":
    main()
