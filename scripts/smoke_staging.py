#!/usr/bin/env python3
"""Staging-only ActivityMap integration smoke test; does not test physical RFID.

Required environment:
  ACTIVITYMAP_TEST_ONLY=YES
  ACTIVITYMAP_ISOLATED_TEST_PROJECT=YES
  ACTIVITYMAP_TEST_ALLOWED_ORIGIN=https://isolated-test-api.example
  ACTIVITYMAP_API_BASE_URL=https://isolated-test-api.example
  ACTIVITYMAP_ORGANIZER_EMAIL=...
  ACTIVITYMAP_ORGANIZER_PASSWORD=...
  ACTIVITYMAP_PARTICIPANT_EMAIL=...
  ACTIVITYMAP_PARTICIPANT_PASSWORD=...

Optional private invitation leg (explicit opt-in; users must already be friends):
  ACTIVITYMAP_INVITATION_SMOKE=YES

Destructive test: requires explicit acknowledgment of an isolated TEST
Supabase/Auth project and an exact allowlisted origin. Refuses the shared
ActivityMap staging deployment. Creates and cancels its own activity;
no secrets or participant details are printed.
"""
import json
import os
import sys
import urllib.error
import urllib.request
from journey_invitation_v86 import (preflight_mutual_friends_v86,
                                    verify_invitation_journey_v86)
from urllib.parse import urlsplit
from datetime import datetime, timedelta, timezone


class RefuseRedirect(urllib.request.HTTPRedirectHandler):
    """Do not forward bearer tokens or credentials to a redirected host."""
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


class ApiFailure(RuntimeError):
    def __init__(self, status: int, detail: str):
        super().__init__(f"HTTP {status}: {detail}")
        self.status = status


def require(name: str) -> str:
    value = os.getenv(name, "").strip()
    if not value:
        raise RuntimeError(f"Missing required environment variable: {name}")
    return value


def validated_base_url(value: str) -> str:
    """Reject credential-bearing, ambiguous or non-TLS staging API origins."""
    base = value.strip().rstrip("/")
    if any(char.isspace() for char in base):
        raise RuntimeError("Staging API URL contains whitespace")
    try:
        parsed = urlsplit(base)
        hostname = parsed.hostname
        _ = parsed.port  # Also validates invalid port values.
    except ValueError:
        raise RuntimeError("Invalid staging API URL") from None
    if (not hostname or parsed.username is not None or parsed.password is not None
            or parsed.path or parsed.query or parsed.fragment):
        raise RuntimeError("Staging API URL must be a bare origin without credentials or a path")
    if parsed.scheme == "https":
        return base
    if parsed.scheme == "http" and hostname in ("127.0.0.1", "localhost", "::1"):
        return base
    raise RuntimeError("Staging API must use HTTPS except for loopback development")


# This public shared staging service can hold real users and must never be
# used as the writable smoke-test target.
_SHARED_STAGING_ORIGIN = "https://activitymap-api-staging.onrender.com"


def require_isolated_target(base: str, *, isolated: str, allowed_origin: str) -> None:
    """Fail before authentication or mutations unless the test target is explicit.

    Environment flags alone cannot prove database isolation. The operator
    must additionally select the exact API origin; never print credentials.
    """
    if isolated != "YES":
        raise RuntimeError("Refusing writes: ACTIVITYMAP_ISOLATED_TEST_PROJECT=YES is required")
    if not allowed_origin:
        raise RuntimeError("Refusing writes: set ACTIVITYMAP_TEST_ALLOWED_ORIGIN explicitly")
    try:
        expected = validated_base_url(allowed_origin)
    except RuntimeError:
        raise RuntimeError("Invalid ACTIVITYMAP_TEST_ALLOWED_ORIGIN") from None
    if base != expected:
        raise RuntimeError("Refusing writes: API origin does not match isolated test allowlist")
    if base == _SHARED_STAGING_ORIGIN:
        raise RuntimeError("Refusing writes: shared ActivityMap staging is not an isolated test project")


def endpoint_url(base: str, path: str) -> str:
    """Health/readiness live at the API root; app actions live under /api/v1."""
    if not path.startswith("/") or path.startswith("//"):
        raise ValueError("Only absolute local API paths are supported")
    return base + (path if path in ("/health", "/ready") else "/api/v1" + path)


def request(base: str, method: str, path: str, *, token: str | None = None, data: dict | None = None):
    url = endpoint_url(base, path)
    headers = {"Accept": "application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    body = None
    if data is not None:
        headers["Content-Type"] = "application/json"
        body = json.dumps(data).encode("utf-8")
    req = urllib.request.Request(url, data=body, method=method, headers=headers)
    try:
        # Standard urlopen follows redirects (possibly to another host).
        # Disable that behavior for all credential-bearing smoke-test calls.
        with urllib.request.build_opener(RefuseRedirect()).open(req, timeout=15) as response:
            payload = response.read()
            return json.loads(payload) if payload else None
    except urllib.error.HTTPError as exc:
        # Errors can contain submitted identifiers and other sensitive values.
        # Never echo the body, URL, Authorization header, or credentials.
        raise ApiFailure(exc.code, "Request rejected") from None


def main() -> None:
    if os.getenv("ACTIVITYMAP_TEST_ONLY") != "YES":
        raise RuntimeError("Refusing to create data without ACTIVITYMAP_TEST_ONLY=YES")
    base = validated_base_url(require("ACTIVITYMAP_API_BASE_URL"))
    require_isolated_target(
        base,
        isolated=os.getenv("ACTIVITYMAP_ISOLATED_TEST_PROJECT", ""),
        allowed_origin=os.getenv("ACTIVITYMAP_TEST_ALLOWED_ORIGIN", ""),
    )
    organizer = require("ACTIVITYMAP_ORGANIZER_EMAIL")
    organizer_pw = require("ACTIVITYMAP_ORGANIZER_PASSWORD")
    participant = require("ACTIVITYMAP_PARTICIPANT_EMAIL")
    participant_pw = require("ACTIVITYMAP_PARTICIPANT_PASSWORD")
    if organizer == participant:
        raise RuntimeError("Provide two separate staging test accounts")

    assert request(base, "GET", "/health")["status"] == "ok"
    assert request(base, "GET", "/ready")["status"] == "ready", "Staging backend cannot reach database"
    organizer_session = request(base, "POST", "/auth/login",
                                data={"email": organizer, "password": organizer_pw})
    rotated = request(base, "POST", "/auth/refresh",
                      data={"refresh_token": organizer_session["refresh_token"]})
    owner_token = rotated["access_token"]
    participant_token = request(base, "POST", "/auth/login",
                                data={"email": participant, "password": participant_pw})["access_token"]
    invitation_flag = os.getenv("ACTIVITYMAP_INVITATION_SMOKE", "NO")
    if invitation_flag not in ("YES", "NO", ""):
        raise RuntimeError("ACTIVITYMAP_INVITATION_SMOKE accepts only YES or NO")
    invitation_enabled = invitation_flag == "YES"
    # Account IDs and accepted friendship are checked BEFORE any event or DM write.
    if invitation_enabled:
        owner_id, guest_id = preflight_mutual_friends_v86(
            request, base, owner_token, participant_token)
    now = datetime.now(timezone.utc)
    start = now + timedelta(minutes=10)
    end = now + timedelta(hours=1)
    activity_id = None
    try:
        activity_draft = {
            "title": "ActivityMap integration smoke test " + now.strftime("%Y%m%dT%H%M%SZ"),
            "description": "Temporary event for automated staging verification.",
            "category": "Testing", "latitude": 37.5503, "longitude": 127.0731,
            "location_name": "Test campus location", "start_at": start.isoformat(),
            "end_at": end.isoformat(), "capacity": 2, "registration_open": True,
            "attendance_enabled": True,
            "check_in_opens_at": (start - timedelta(minutes=15)).isoformat(),
            "check_in_closes_at": (start + timedelta(minutes=30)).isoformat(),
        }
        activity = request(base, "POST", "/activities", token=owner_token,
                           data=activity_draft)
        activity_id = activity["id"]
        discovered = request(base, "GET", "/activities")
        assert any(x["id"] == activity_id for x in discovered), "Activity not discoverable"
        if invitation_enabled:
            verify_invitation_journey_v86(
                request, base, owner_token, participant_token,
                owner_id, guest_id,
                {**activity_draft, "id": activity_id, "status": "ACTIVE"})
            print("PASS: private invitation delivery, public event ID and no automatic join")
        request(base, "POST", f"/activities/{activity_id}/join", token=participant_token)
        participation = request(base, "GET", f"/activities/{activity_id}/participation",
                                token=participant_token)
        assert participation["attendance_status"] == "JOINED"
        joined = request(base, "GET", "/me/activities", token=participant_token)
        assert any(row["activity_id"] == activity_id for row in joined)
        request(base, "POST", f"/activities/{activity_id}/messages",
                token=participant_token, data={"content": "Staging chat message"})
        messages = request(base, "GET", f"/activities/{activity_id}/messages",
                           token=participant_token)
        assert any(m["content"] == "Staging chat message" for m in messages)
        attendees = request(base, "GET", f"/activities/{activity_id}/attendance",
                            token=owner_token)
        user_id = next(row["user_id"] for row in attendees if row["left_at"] is None)
        request(base, "POST", f"/activities/{activity_id}/attendance/{user_id}",
                token=owner_token)
        checked = request(base, "GET", f"/activities/{activity_id}/participation",
                          token=participant_token)
        assert checked["attendance_status"] == "CHECKED_IN"
        assert checked["check_in_method"] == "MANUAL"
        request(base, "DELETE", f"/activities/{activity_id}/join", token=participant_token)
        try:
            request(base, "GET", f"/activities/{activity_id}/chat-access", token=participant_token)
        except ApiFailure as exc:
            assert exc.status == 403, f"Expected 403 after leave, got {exc.status}"
        else:
            raise AssertionError("Former participant can still access chat")
        print("PASS: auth refresh, discovery, join/leave, chat access, manual check-in")
    finally:
        if activity_id:
            try:
                request(base, "PATCH", f"/activities/{activity_id}/state",
                        token=owner_token, data={"status": "CANCELLED"})
                access = request(base, "GET", f"/activities/{activity_id}/chat-access",
                                 token=owner_token)
                assert access["status"] == "READ_ONLY"
                remaining = datetime.fromisoformat(access["closes_at"].replace("Z", "+00:00")) - datetime.now(timezone.utc)
                assert 19 * 3600 < remaining.total_seconds() <= 20 * 3600 + 60
                print("PASS: cancellation is read-only with a 20-hour chat window")
            except Exception:
                print("WARNING: cleanup could not be confirmed; inspect test project activities.", file=sys.stderr)
                raise


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(f"Smoke test failed: {exc}", file=sys.stderr)
        raise SystemExit(1) from None
