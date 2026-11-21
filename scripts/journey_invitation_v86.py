"""v86 opt-in invitation stage for the isolated two-account ActivityMap smoke test.

No credentials, account names, private notes or full API responses are logged.
Only an existing mutual friendship authorizes a test DM. Its public event UUID
is a discovery hint, not a booking, membership token, or chat permission.
"""
from datetime import datetime
from uuid import UUID


class JourneyPreflightError(RuntimeError):
    """Safe failure before creating events or sending any messages."""


def _uuid(value: object) -> str:
    try:
        return str(UUID(str(value)))
    except (TypeError, ValueError, AttributeError):
        raise JourneyPreflightError("Test account/event identity is invalid") from None


def preflight_mutual_friends_v86(request_fn, base: str, organizer_token: str,
                                 participant_token: str) -> tuple[str, str]:
    """Fail closed before writing a temporary event or posting an invitation."""
    owner = request_fn(base, "GET", "/me", token=organizer_token)
    guest = request_fn(base, "GET", "/me", token=participant_token)
    if not isinstance(owner, dict) or not isinstance(guest, dict):
        raise JourneyPreflightError("Staging account lookup failed")
    owner_id, guest_id = _uuid(owner.get("id")), _uuid(guest.get("id"))
    if owner_id == guest_id:
        raise JourneyPreflightError("Staging smoke requires distinct test users")
    owner_state = request_fn(base, "GET", f"/me/friends/{guest_id}", token=organizer_token)
    guest_state = request_fn(base, "GET", f"/me/friends/{owner_id}", token=participant_token)
    if (not isinstance(owner_state, dict) or owner_state.get("status") != "friends"
            or not isinstance(guest_state, dict) or guest_state.get("status") != "friends"):
        raise JourneyPreflightError(
            "Invitation smoke requires an already accepted friendship in both directions")
    return owner_id, guest_id


def build_public_invitation_v86(activity: dict) -> str:
    """Exactly the v74 public share format; NEVER include user IDs or JWTs."""
    if not isinstance(activity, dict):
        raise JourneyPreflightError("The created test activity is invalid")
    try:
        activity_id = _uuid(activity["id"])
        title = activity["title"]
        venue = activity["location_name"]
        start = datetime.fromisoformat(activity["start_at"].replace("Z", "+00:00"))
    except (KeyError, AttributeError, TypeError, ValueError):
        raise JourneyPreflightError("The created test activity is incomplete") from None
    if (not isinstance(title, str) or not 0 < len(title) <= 120
            or not isinstance(venue, str) or not 0 < len(venue) <= 160
            or any(ord(ch) < 32 or 127 <= ord(ch) <= 159 for ch in title + venue)
            or title != title.strip() or venue != venue.strip()
            or start.tzinfo is None or activity.get("status") != "ACTIVE"):
        raise JourneyPreflightError("The test activity cannot form a public invitation")
    months = ("Jan", "Feb", "Mar", "Apr", "May", "Jun",
              "Jul", "Aug", "Sep", "Oct", "Nov", "Dec")
    when = f"{start.day} {months[start.month-1]} {start.year}, {start.hour:02d}:{start.minute:02d}"
    lines = [
        "✨ ActivityMap invitation",
        "",
        title,
        f"📅 {when}",
        f"📍 {venue}",
        "",
        ("Check availability in ActivityMap before joining."
         if activity.get("registration_open") is True else
         "Registration is currently closed. Check the activity details for updates."),
        f'Open ActivityMap → Explore and search for "{title}".',
        f"ActivityMap event ID: {activity_id}",
    ]
    return "\n".join(lines)


def verify_invitation_journey_v86(request_fn, base: str,
                                  owner_token: str, guest_token: str,
                                  owner_id: str, guest_id: str,
                                  activity: dict) -> None:
    """Check invitation delivery, exact public identifier, and NO implicit join."""
    owner_id, guest_id = _uuid(owner_id), _uuid(guest_id)
    event_id = _uuid(activity.get("id"))
    # The original new event must not have an existing guest membership.
    before = request_fn(base, "GET", f"/activities/{event_id}/participation",
                        token=guest_token)
    if before is not None:
        raise AssertionError("Guest already has an activity membership before invitation")
    text = build_public_invitation_v86(activity)
    sent = request_fn(base, "POST", f"/me/direct-messages/{guest_id}",
                      token=owner_token, data={"content": text})
    if (not isinstance(sent, dict) or sent.get("content") != text
            or sent.get("sender_id") != owner_id
            or not isinstance(sent.get("sent_at"), str)):
        raise AssertionError("Invitation DM was not confirmed for the sending test user")
    sent_id = _uuid(sent.get("id"))
    inbox = request_fn(base, "GET", f"/me/direct-messages/{owner_id}",
                       token=guest_token)
    if (not isinstance(inbox, list) or not any(
        isinstance(row, dict) and row.get("id") == sent_id
        and row.get("content") == text and row.get("sender_id") == owner_id
        for row in inbox)):
        raise AssertionError("Recipient did not receive the exact authorized invitation")
    after = request_fn(base, "GET", f"/activities/{event_id}/participation",
                       token=guest_token)
    if after is not None:
        raise AssertionError("Receiving an invitation must not register the guest")
