"""Offline v86 two-account acceptance checks: NEVER contact staging or send DMs."""
from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from journey_invitation_v86 import (
    JourneyPreflightError, build_public_invitation_v86,
    preflight_mutual_friends_v86, verify_invitation_journey_v86,
)

OWNER = "11111111-1111-4111-8111-111111111111"
GUEST = "22222222-2222-4222-8222-222222222222"
EVENT = "33333333-3333-4333-8333-333333333333"
MSG = "44444444-4444-4444-8444-444444444444"

ACTIVITY = {
    "id": EVENT,
    "title": "Staging Study Walk",
    "location_name": "Test Campus",
    "start_at": "2026-11-20T10:30:00+00:00",
    "status": "ACTIVE",
    "registration_open": True,
}


class FakeTestTransport:
    def __init__(self):
        self.calls = []
        self.friends = True
        self.return_changed_message = False
        self.auto_join_bug = False
        self.guest_joined = False
        self.sent = None

    def __call__(self, base, method, path, *, token=None, data=None):
        assert base == "https://isolated-staging.example"
        self.calls.append((method, path, token))
        if method == "GET" and path == "/me":
            return {"id": OWNER if token == "owner-token" else GUEST}
        if method == "GET" and path.startswith("/me/friends/"):
            return {"status": "friends" if self.friends else "incoming"}
        if method == "GET" and path == f"/activities/{EVENT}/participation":
            assert token == "guest-token"
            return {"attendance_status": "JOINED"} if self.guest_joined else None
        if method == "POST" and path == f"/me/direct-messages/{GUEST}":
            assert token == "owner-token" and isinstance(data, dict)
            self.sent = data["content"]
            if self.auto_join_bug:
                self.guest_joined = True
            return {"id": MSG, "sender_id": OWNER,
                    "content": "mutated" if self.return_changed_message else self.sent,
                    "sent_at": "2026-11-18T14:00:00Z"}
        if method == "GET" and path == f"/me/direct-messages/{OWNER}":
            assert token == "guest-token"
            return [{"id": MSG, "sender_id": OWNER,
                     "content": self.sent, "sent_at": "2026-11-18T14:00:00Z"}]
        raise AssertionError("Unexpected test journey route, method or account")


class InvitationJourneyV86Test(unittest.TestCase):
    def setUp(self):
        self.gateway = FakeTestTransport()
        self.base = "https://isolated-staging.example"

    def test_exact_public_v74_invitation_grammar(self):
        text = build_public_invitation_v86(ACTIVITY)
        self.assertEqual(text.split("\n"), [
            "✨ ActivityMap invitation", "", "Staging Study Walk",
            "📅 20 Nov 2026, 10:30", "📍 Test Campus", "",
            "Check availability in ActivityMap before joining.",
            'Open ActivityMap → Explore and search for "Staging Study Walk".',
            f"ActivityMap event ID: {EVENT}",
        ])
        self.assertEqual(len(text.split("\n")), 9)
        self.assertNotIn(OWNER, text)
        self.assertNotIn(GUEST, text)

    def test_explicitly_closed_registration_is_not_misrepresented(self):
        activity = {**ACTIVITY, "registration_open": False}
        text = build_public_invitation_v86(activity)
        self.assertIn("Registration is currently closed.", text)
        self.assertNotIn("Check availability in ActivityMap before joining.", text)

    def test_invalid_public_identity_is_rejected(self):
        for bad in ["fake-id", "", None, 42, {}]:
            with self.subTest(bad=bad), self.assertRaises(JourneyPreflightError):
                build_public_invitation_v86({**ACTIVITY, "id": bad})

    def test_unsafe_titles_and_locations_are_rejected(self):
        for field, value in [
            ("title", ""), ("title", "  padded"),
            ("title", "test\ninjection"), ("title", "x"*121),
            ("location_name", "Test\x00Campus"), ("location_name", "z"*161),
        ]:
            with self.subTest(field=field), self.assertRaises(JourneyPreflightError):
                build_public_invitation_v86({**ACTIVITY, field: value})

    def test_bad_schedule_and_inactive_event_never_send(self):
        for activity in [
            {**ACTIVITY, "start_at": "invalid"},
            {**ACTIVITY, "start_at": "2026-11-20T10:30:00"},
            {**ACTIVITY, "status": "CANCELLED"},
            {**ACTIVITY, "status": "COMPLETED"},
        ]:
            with self.subTest(activity=activity), self.assertRaises(JourneyPreflightError):
                build_public_invitation_v86(activity)

    def test_preflight_requires_two_distinct_existing_users(self):
        self.assertEqual(preflight_mutual_friends_v86(
            self.gateway, self.base, "owner-token", "guest-token"), (OWNER,GUEST))
        self.assertEqual(len(self.gateway.calls), 4)
        self.assertTrue(all(method == "GET" for method, _, _ in self.gateway.calls))

    def test_preflight_rejects_not_friends_before_any_side_effect(self):
        self.gateway.friends = False
        with self.assertRaisesRegex(JourneyPreflightError,"already accepted friendship"):
            preflight_mutual_friends_v86(self.gateway, self.base, "owner-token", "guest-token")
        self.assertFalse(any(method == "POST" for method, _, _ in self.gateway.calls))
        self.assertIsNone(self.gateway.sent)

    def test_preflight_rejects_same_actor_without_friend_queries(self):
        def same_account(base, method, path, **kw):
            return {"id": OWNER}
        with self.assertRaisesRegex(JourneyPreflightError, "distinct test users"):
            preflight_mutual_friends_v86(
                same_account, self.base, "owner-token", "guest-token")

    def test_delivery_journey_verifies_recipient_and_never_auto_joins(self):
        verify_invitation_journey_v86(
            self.gateway, self.base, "owner-token", "guest-token",
            OWNER, GUEST, ACTIVITY)
        self.assertIsNotNone(self.gateway.sent)
        self.assertFalse(self.gateway.guest_joined)
        self.assertEqual([step[0] for step in self.gateway.calls],
            ["GET","POST","GET","GET"])
        self.assertEqual([step[2] for step in self.gateway.calls],
            ["guest-token","owner-token","guest-token","guest-token"])
        self.assertTrue(self.gateway.sent.endswith(f"ActivityMap event ID: {EVENT}"))

    def test_bad_send_acknowledgement_fails_closed(self):
        self.gateway.return_changed_message = True
        with self.assertRaisesRegex(AssertionError, "was not confirmed"):
            verify_invitation_journey_v86(
                self.gateway, self.base, "owner-token", "guest-token",
                OWNER, GUEST, ACTIVITY)
        self.assertFalse(any(p == f"/me/direct-messages/{OWNER}" for _,p,_ in self.gateway.calls))

    def test_receiving_an_invite_cannot_automatically_register(self):
        self.gateway.auto_join_bug = True
        with self.assertRaisesRegex(AssertionError, "must not register"):
            verify_invitation_journey_v86(
                self.gateway, self.base, "owner-token", "guest-token",
                OWNER, GUEST, ACTIVITY)

    def test_guest_prejoined_activity_blocks_invitation_send(self):
        self.gateway.guest_joined = True
        with self.assertRaisesRegex(AssertionError, "already has an activity membership"):
            verify_invitation_journey_v86(
                self.gateway, self.base, "owner-token", "guest-token",
                OWNER, GUEST, ACTIVITY)
        self.assertIsNone(self.gateway.sent)

    def test_sender_cannot_choose_an_unverified_identity(self):
        with self.assertRaises(JourneyPreflightError):
            verify_invitation_journey_v86(
                self.gateway, self.base, "owner-token", "guest-token",
                "not-an-id", GUEST, ACTIVITY)
        self.assertEqual(self.gateway.calls, [])

    def test_smoke_invite_stage_is_opt_in_before_join_and_cleanup_is_retained(self):
        source = (Path(__file__).resolve().parents[1] / "smoke_staging.py").read_text(encoding="utf-8")
        preflight = source.index("preflight_mutual_friends_v86(")
        publish = source.index('request(base, "POST", "/activities"')
        invite = source.index("verify_invitation_journey_v86(", preflight)
        join = source.index('request(base, "POST", f"/activities/{activity_id}/join"')
        self.assertLess(preflight, publish)
        self.assertLess(publish, invite)
        self.assertLess(invite, join)
        self.assertIn('invitation_enabled = invitation_flag == "YES"', source)
        self.assertIn("if invitation_enabled:", source)
        self.assertIn('if activity_id:', source)
        self.assertIn('"status": "CANCELLED"', source)
        self.assertIn("Refusing to create data without ACTIVITYMAP_TEST_ONLY=YES", source)

    def test_security_controls_are_preserved_without_new_external_dependencies(self):
        source = (Path(__file__).resolve().parents[1] / "smoke_staging.py").read_text(encoding="utf-8")
        for marker in ("class RefuseRedirect", "validated_base_url(",
                       "ACTIVITYMAP_ORGANIZER_PASSWORD", "ACTIVITYMAP_PARTICIPANT_PASSWORD",
                       'ApiFailure(exc.code, "Request rejected")'):
            self.assertIn(marker, source)
        helper = (Path(__file__).resolve().parents[1] /
                  "journey_invitation_v86.py").read_text(encoding="utf-8")
        for forbidden in ("requests.post(", "httpx.", "SUPABASE_SERVICE_ROLE",
                          "print(text)", "print(owner_id)", "Authorization"):
            self.assertNotIn(forbidden, helper)


if __name__ == "__main__":
    unittest.main()
